import User from '../Models/User.js';
import Company from '../Models/Company.js';
import Dealer from '../Models/Dealer.js';
import { ApiError } from '../utils/ApiError.js';
import {
  setAuthCookies,
  clearAuthCookies,
  ensureCsrfCookie,
} from '../services/cookieService.js';
import {
  createRefreshSession,
  rotateRefreshSession,
  revokeSessionByToken,
  revokeAllUserSessions,
} from '../services/sessionService.js';
import {
  consumeEmailVerification,
  issueEmailVerification,
  issuePasswordReset,
  consumePasswordReset,
  formatSafeUser,
} from '../services/authService.js';
import { notifyAdminsOfDealer } from '../services/dealerVerificationService.js';
import { logSecurityEvent } from '../utils/auditLogger.js';

const parseCategories = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  return String(val)
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
};

export const getCsrf = (req, res) => {
  const csrfToken = ensureCsrfCookie(req, res);
  res.status(200).json({ success: true, csrfToken });
};

export const registerCorporate = async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const email = data.email.toLowerCase();
    const companyEmail = data.companyEmail.toLowerCase();

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new ApiError(409, 'An account with this email already exists.'));
    }

    const companyDupQuery = [{ companyEmail }];
    if (data.GSTIN) companyDupQuery.push({ GSTIN: data.GSTIN.toUpperCase() });
    const existingCompany = await Company.findOne({ $or: companyDupQuery });
    if (existingCompany) {
      return next(new ApiError(409, 'A corporate company with this email or GSTIN is already registered.'));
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
        contactName: data.fullName,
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
          contactName: data.fullName,
          contactPhone: data.phone,
        },
      ],
    });

    // Strict server-assigned role and accountType
    const user = await User.create({
      name: data.fullName,
      email,
      phone: data.phone,
      password: data.password,
      authProvider: 'LOCAL',
      role: 'USER',
      accountType: 'CORPORATE_COMPANY',
      companyId: company._id,
      isEmailVerified: false,
      isActive: true,
      accountStatus: 'PENDING_VERIFICATION',
    });

    company.ownerId = user._id;
    await company.save();

    const devVerificationToken = await issueEmailVerification(user);
    logSecurityEvent('CORPORATE_USER_REGISTERED', {
      userId: user._id.toString(),
      companyId: company._id.toString(),
    });

    res.status(201).json({
      success: true,
      requiresEmailVerification: true,
      email: user.email,
      message: 'Corporate account created. Please verify your email to activate your session.',
      ...(process.env.NODE_ENV !== 'production' ? { devVerificationToken } : {}),
    });
  } catch (err) {
    next(err);
  }
};

export const registerDealer = async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const ownerEmail = data.email.toLowerCase();
    const businessEmail = data.businessEmail.toLowerCase();

    const existingUser = await User.findOne({ email: ownerEmail });
    if (existingUser) {
      return next(new ApiError(409, 'An account with this email already exists.'));
    }

    const existingDealer = await Dealer.findOne({ businessEmail });
    if (existingDealer) {
      return next(new ApiError(409, 'A gifting dealer with this business email already exists.'));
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
      ownerName: data.ownerName,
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

    // Strict server-assigned role and accountType
    const user = await User.create({
      name: data.ownerName,
      email: ownerEmail,
      phone: data.phone,
      password: data.password,
      authProvider: 'LOCAL',
      role: 'USER',
      accountType: 'GIFTING_BUSINESS_DEALER',
      dealerId: dealer._id,
      isEmailVerified: false,
      isActive: true,
      accountStatus: 'PENDING_VERIFICATION',
    });

    dealer.userId = user._id;
    await dealer.save();

    await notifyAdminsOfDealer(dealer);
    const devVerificationToken = await issueEmailVerification(user);

    logSecurityEvent('DEALER_USER_REGISTERED_PENDING', {
      userId: user._id.toString(),
      dealerId: dealer._id.toString(),
    });

    res.status(201).json({
      success: true,
      requiresEmailVerification: true,
      email: user.email,
      verificationStatus: dealer.verificationStatus,
      message:
        'Dealer application submitted. Verify your email while an administrator reviews your business documents.',
      ...(process.env.NODE_ENV !== 'production' ? { devVerificationToken } : {}),
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password, rememberMe = true } = req.validatedBody;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      logSecurityEvent('LOGIN_FAILED_UNKNOWN_USER', { email: email.toLowerCase() });
      return next(new ApiError(401, 'Invalid email or password.'));
    }

    if (!user.isActive || user.accountStatus === 'SUSPENDED') {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_SUSPENDED',
        message: 'Your account is suspended. Contact platform support.',
      });
    }

    if (!user.password) {
      return next(
        new ApiError(400, 'This account uses Google Sign-In. Please click "Continue with Google".')
      );
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      logSecurityEvent('LOGIN_FAILED_BAD_PASSWORD', { userId: user._id.toString() });
      return next(new ApiError(401, 'Invalid email or password.'));
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({
        success: false,
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email,
        message: 'Email not verified. Please verify your email before signing in.',
      });
    }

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
    setAuthCookies(res, { accessToken, refreshToken, rememberMe });
    ensureCsrfCookie(req, res);

    logSecurityEvent('LOGIN_SUCCESS', {
      userId: user._id.toString(),
      role: user.role,
      accountType: user.accountType,
    });

    const populated = await User.findById(user._id).populate(
      'companyId',
      'companyName GSTIN logo industry'
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      user: formatSafeUser(populated || user, dealer),
    });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate(
      'companyId',
      'companyName GSTIN logo industry'
    );
    if (!user) return next(new ApiError(404, 'User not found'));

    let dealer = null;
    if (user.accountType === 'GIFTING_BUSINESS_DEALER' && user.dealerId) {
      dealer = await Dealer.findById(user.dealerId);
    }

    ensureCsrfCookie(req, res);
    res.status(200).json({
      success: true,
      user: formatSafeUser(user, dealer),
    });
  } catch (err) {
    next(err);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const rawRefreshToken = req.cookies?.giftora_refresh;
    const { user, accessToken, refreshToken, concurrentGrace } = await rotateRefreshSession({
      rawRefreshToken,
      req,
    });

    const isProd = process.env.NODE_ENV === 'production';
    const sameSite = process.env.COOKIE_SAME_SITE || (isProd ? 'none' : 'lax');
    const secure = isProd || sameSite === 'none';
    const domain = process.env.COOKIE_DOMAIN || undefined;

    if (concurrentGrace) {
      res.cookie('giftora_access', accessToken, {
        httpOnly: true,
        secure,
        sameSite,
        path: '/',
        ...(domain ? { domain } : {}),
        maxAge: 15 * 60 * 1000,
      });
    } else {
      setAuthCookies(res, { accessToken, refreshToken, rememberMe: true });
    }

    ensureCsrfCookie(req, res);

    let dealer = null;
    if (user.accountType === 'GIFTING_BUSINESS_DEALER' && user.dealerId) {
      dealer = await Dealer.findById(user.dealerId);
    }

    const populated = await User.findById(user._id).populate(
      'companyId',
      'companyName GSTIN logo industry'
    );

    res.status(200).json({
      success: true,
      message: 'Session refreshed',
      user: formatSafeUser(populated || user, dealer),
    });
  } catch (err) {
    clearAuthCookies(res);
    next(err);
  }
};

export const logout = async (req, res, next) => {
  try {
    await revokeSessionByToken(req.cookies?.giftora_refresh);
    clearAuthCookies(res);
    logSecurityEvent('LOGOUT', { userId: req.user?._id?.toString() || 'unknown' });
    res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};

export const logoutAll = async (req, res, next) => {
  try {
    await revokeAllUserSessions(req.user._id);
    clearAuthCookies(res);
    logSecurityEvent('LOGOUT_ALL_SESSIONS', { userId: req.user._id.toString() });
    res.status(200).json({ success: true, message: 'All active sessions revoked.' });
  } catch (err) {
    next(err);
  }
};

export const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.validatedBody;
    const user = await consumeEmailVerification(token);

    let dealer = null;
    if (user.accountType === 'GIFTING_BUSINESS_DEALER' && user.dealerId) {
      dealer = await Dealer.findById(user.dealerId);
    }

    const { accessToken, refreshToken } = await createRefreshSession({ user, req });
    setAuthCookies(res, { accessToken, refreshToken, rememberMe: true });
    ensureCsrfCookie(req, res);

    const populated = await User.findById(user._id).populate(
      'companyId',
      'companyName GSTIN logo industry'
    );

    res.status(200).json({
      success: true,
      message: 'Email verified successfully.',
      user: formatSafeUser(populated || user, dealer),
    });
  } catch (err) {
    next(err);
  }
};

export const resendVerification = async (req, res, next) => {
  try {
    const { email } = req.validatedBody;
    const user = await User.findOne({ email: email.toLowerCase() });
    let devVerificationToken;

    if (user && !user.isEmailVerified) {
      devVerificationToken = await issueEmailVerification(user);
    }

    res.status(200).json({
      success: true,
      message: 'If an unverified account exists for this email, a verification link has been sent.',
      ...(process.env.NODE_ENV !== 'production' && devVerificationToken ? { devVerificationToken } : {}),
    });
  } catch (err) {
    next(err);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.validatedBody;
    const user = await User.findOne({ email: email.toLowerCase() });
    let devResetToken;

    if (user) {
      devResetToken = await issuePasswordReset(user);
      logSecurityEvent('PASSWORD_RESET_REQUESTED', { userId: user._id.toString() });
    }

    res.status(200).json({
      success: true,
      message: 'If an account matches this email, password reset instructions have been issued.',
      ...(process.env.NODE_ENV !== 'production' && devResetToken ? { devResetToken } : {}),
    });
  } catch (err) {
    next(err);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.validatedBody;
    const user = await consumePasswordReset(token, password);
    if (user.authProvider === 'GOOGLE') {
      user.authProvider = 'HYBRID';
      await user.save({ validateBeforeSave: false });
    }
    await revokeAllUserSessions(user._id);
    clearAuthCookies(res);
    logSecurityEvent('PASSWORD_RESET_COMPLETED', { userId: user._id.toString() });

    res.status(200).json({
      success: true,
      message: 'Password updated successfully. Please sign in with your new password.',
    });
  } catch (err) {
    next(err);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.validatedBody;
    const user = await User.findById(req.user._id).select('+password');
    if (!user) return next(new ApiError(404, 'User not found'));

    const matches = await user.comparePassword(currentPassword);
    if (!matches) return next(new ApiError(400, 'Current password is incorrect.'));

    user.password = newPassword;
    await user.save();
    await revokeAllUserSessions(user._id);
    clearAuthCookies(res);
    logSecurityEvent('PASSWORD_CHANGED', { userId: user._id.toString() });

    res.status(200).json({
      success: true,
      message: 'Password changed successfully. Please sign in again.',
    });
  } catch (err) {
    next(err);
  }
};

export const toggleWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const user = await User.findById(req.user._id);
    const exists = user.wishlist.some((id) => id.toString() === productId);
    if (exists) {
      user.wishlist = user.wishlist.filter((id) => id.toString() !== productId);
    } else {
      user.wishlist.push(productId);
    }
    await user.save({ validateBeforeSave: false });
    res.status(200).json({ success: true, wishlist: user.wishlist });
  } catch (err) {
    next(err);
  }
};
