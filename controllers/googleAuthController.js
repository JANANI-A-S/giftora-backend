import User from '../Models/User.js';
import Company from '../Models/Company.js';
import Dealer from '../Models/Dealer.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyGoogleIdToken } from '../services/googleAuthService.js';
import { signGoogleSetupToken, verifyGoogleSetupToken } from '../utils/generateToken.js';
import { createRefreshSession } from '../services/sessionService.js';
import { setAuthCookies, ensureCsrfCookie } from '../services/cookieService.js';
import { formatSafeUser } from '../services/authService.js';
import { notifyAdminsOfDealer } from '../services/dealerVerificationService.js';
import { googleCorporateCompleteSchema } from '../validators/companyValidator.js';
import { googleDealerCompleteSchema } from '../validators/dealerValidator.js';
import { logSecurityEvent } from '../utils/auditLogger.js';

const parseCategories = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  return String(val)
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
};

export const googleSignIn = async (req, res, next) => {
  try {
    const { idToken } = req.validatedBody;
    const verifierOverride = req.app.get('googleVerifier');
    const googleProfile = await verifyGoogleIdToken(idToken, verifierOverride);

    // 1. Lookup by googleId first, then by verified email for secure account linking
    let user = await User.findOne({
      $or: [{ googleId: googleProfile.googleId }, { email: googleProfile.email }],
    });

    if (user) {
      if (!user.isActive || user.accountStatus === 'SUSPENDED') {
        return res.status(403).json({
          success: false,
          code: 'ACCOUNT_SUSPENDED',
          message: 'Your account is suspended. Contact platform support.',
        });
      }

      // Securely link Google identity without altering existing role or accountType
      if (!user.googleId) {
        user.googleId = googleProfile.googleId;
        user.authProvider = user.authProvider === 'LOCAL' ? 'HYBRID' : user.authProvider;
      } else if (user.googleId !== googleProfile.googleId) {
        return next(new ApiError(409, 'This email is already linked to a different Google account.'));
      }

      if (!user.isEmailVerified) {
        user.isEmailVerified = true;
        if (user.accountStatus === 'PENDING_VERIFICATION') {
          user.accountStatus = 'ACTIVE';
        }
      }
      await user.save({ validateBeforeSave: false });

      let dealer = null;
      if (user.accountType === 'GIFTING_BUSINESS_DEALER' && user.dealerId) {
        dealer = await Dealer.findById(user.dealerId);
        if (dealer?.verificationStatus === 'SUSPENDED') {
          return res.status(403).json({
            success: false,
            code: 'ACCOUNT_SUSPENDED',
            message: 'Your dealer account is suspended.',
          });
        }
      }

      const { accessToken, refreshToken } = await createRefreshSession({ user, req });
      setAuthCookies(res, { accessToken, refreshToken, rememberMe: true });
      ensureCsrfCookie(req, res);

      const populated = await User.findById(user._id).populate(
        'companyId',
        'companyName GSTIN logo industry'
      );

      logSecurityEvent('GOOGLE_LOGIN_SUCCESS', {
        userId: user._id.toString(),
        role: user.role,
        accountType: user.accountType,
        linked: user.authProvider === 'HYBRID',
      });

      return res.status(200).json({
        success: true,
        needsProfileCompletion: false,
        user: formatSafeUser(populated || user, dealer),
      });
    }

    // 2. New Google user -> issue short-lived signed onboarding token (never trust frontend email/googleId)
    const googleSetupToken = signGoogleSetupToken(googleProfile);
    logSecurityEvent('GOOGLE_NEW_USER_ONBOARDING_STARTED', { email: googleProfile.email });

    return res.status(200).json({
      success: true,
      needsProfileCompletion: true,
      googleSetupToken,
      profile: {
        email: googleProfile.email,
        name: googleProfile.name,
        picture: googleProfile.picture,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const completeGoogleOnboarding = async (req, res, next) => {
  try {
    const requestedType = req.body?.accountType;
    if (!['CORPORATE_COMPANY', 'GIFTING_BUSINESS_DEALER'].includes(requestedType)) {
      return next(new ApiError(400, 'Select a valid account type: Corporate Company or Gifting Business Dealer.'));
    }

    let googleData;
    try {
      googleData = verifyGoogleSetupToken(req.body.googleSetupToken);
    } catch {
      return next(new ApiError(401, 'Google verification session expired. Please click Continue with Google again.'));
    }

    const email = googleData.email.toLowerCase();
    const existingUser = await User.findOne({
      $or: [{ googleId: googleData.googleId }, { email }],
    });
    if (existingUser) {
      return next(new ApiError(409, 'An account already exists for this Google identity. Please sign in.'));
    }

    if (requestedType === 'CORPORATE_COMPANY') {
      const parsed = googleCorporateCompleteSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(new ApiError(400, parsed.error.issues[0]?.message || 'Validation failed'));
      }
      const data = parsed.data;
      const companyEmail = data.companyEmail.toLowerCase();
      const dupQuery = [{ companyEmail }];
      if (data.GSTIN) dupQuery.push({ GSTIN: data.GSTIN.toUpperCase() });
      const dupCompany = await Company.findOne({ $or: dupQuery });
      if (dupCompany) {
        return next(new ApiError(409, 'A company with this email or GSTIN is already registered.'));
      }

      const company = await Company.create({
        companyName: data.companyName,
        website: data.website || '',
        industry: data.industry,
        companyEmail,
        phone: data.companyPhone,
        GSTIN: data.GSTIN || '',
        address: data.address,
        city: data.city,
        state: data.state,
        pinCode: data.pinCode,
        billingAddress: {
          label: 'Headquarters',
          line1: data.address,
          city: data.city,
          state: data.state,
          postalCode: data.pinCode,
          country: 'India',
          contactName: googleData.name,
          contactPhone: data.phone,
        },
        deliveryAddresses: [
          {
            label: `${data.city} Headquarters`,
            line1: data.address,
            city: data.city,
            state: data.state,
            postalCode: data.pinCode,
            country: 'India',
            contactName: googleData.name,
            contactPhone: data.phone,
          },
        ],
      });

      const user = await User.create({
        name: googleData.name,
        email,
        phone: data.phone,
        googleId: googleData.googleId,
        authProvider: 'GOOGLE',
        role: 'USER',
        accountType: 'CORPORATE_COMPANY',
        companyId: company._id,
        isEmailVerified: true,
        isActive: true,
        accountStatus: 'ACTIVE',
      });

      company.ownerId = user._id;
      await company.save();

      const { accessToken, refreshToken } = await createRefreshSession({ user, req });
      setAuthCookies(res, { accessToken, refreshToken, rememberMe: true });
      ensureCsrfCookie(req, res);

      const populated = await User.findById(user._id).populate(
        'companyId',
        'companyName GSTIN logo industry'
      );

      logSecurityEvent('GOOGLE_CORPORATE_ONBOARDED', {
        userId: user._id.toString(),
        companyId: company._id.toString(),
      });

      return res.status(201).json({
        success: true,
        user: formatSafeUser(populated || user),
      });
    }

    // GIFTING_BUSINESS_DEALER onboarding via Google
    const parsed = googleDealerCompleteSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new ApiError(400, parsed.error.issues[0]?.message || 'Validation failed'));
    }
    const data = parsed.data;
    const businessEmail = data.businessEmail.toLowerCase();
    const existingDealer = await Dealer.findOne({ businessEmail });
    if (existingDealer) {
      return next(new ApiError(409, 'A dealer with this business email is already registered.'));
    }

    const files = req.files || {};
    const logoFile = files.logo?.[0];
    const verificationDocuments = [];
    const pushDocs = (field, docType) => {
      (files[field] || []).forEach((f) => {
        verificationDocuments.push({
          docType,
          originalName: f.originalname,
          storagePath: f.path,
          mimeType: f.mimetype,
          size: f.size,
        });
      });
    };
    pushDocs('gstCertificate', 'GST Certificate');
    pushDocs('businessRegistration', 'Business Registration');
    pushDocs('supportingDocuments', 'Supporting Document');

    const dealer = await Dealer.create({
      businessName: data.businessName,
      businessType: data.businessType,
      ownerName: googleData.name,
      businessEmail,
      phone: data.businessPhone,
      GSTIN: data.GSTIN || '',
      registrationNumber: data.registrationNumber || '',
      website: data.website || '',
      address: data.address,
      city: data.city,
      state: data.state,
      pinCode: data.pinCode,
      productCategories: parseCategories(data.productCategories),
      description: data.description,
      yearsOfExperience: Number(data.yearsOfExperience || 1),
      productSpecialization: data.productSpecialization || '',
      sustainabilityPractices: data.sustainabilityPractices || '',
      logo: logoFile ? `/uploads/${logoFile.filename}` : '',
      verificationDocuments,
      verificationStatus: 'PENDING',
    });

    const user = await User.create({
      name: googleData.name,
      email,
      phone: data.phone,
      googleId: googleData.googleId,
      authProvider: 'GOOGLE',
      role: 'USER',
      accountType: 'GIFTING_BUSINESS_DEALER',
      dealerId: dealer._id,
      isEmailVerified: true,
      isActive: true,
      accountStatus: 'ACTIVE',
    });

    dealer.userId = user._id;
    await dealer.save();

    await notifyAdminsOfDealer(dealer);

    const { accessToken, refreshToken } = await createRefreshSession({ user, req });
    setAuthCookies(res, { accessToken, refreshToken, rememberMe: true });
    ensureCsrfCookie(req, res);

    logSecurityEvent('GOOGLE_DEALER_ONBOARDED_PENDING', {
      userId: user._id.toString(),
      dealerId: dealer._id.toString(),
    });

    return res.status(201).json({
      success: true,
      user: formatSafeUser(user, dealer),
    });
  } catch (err) {
    next(err);
  }
};
