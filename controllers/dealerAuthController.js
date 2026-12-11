import User from '../Models/User.js';
import Dealer from '../Models/Dealer.js';
import { ApiError } from '../utils/ApiError.js';
import { issueEmailVerification } from '../services/authService.js';
import { notifySuperAdminsOfDealer } from '../services/dealerVerificationService.js';
import { logSecurityEvent } from '../utils/auditLogger.js';

const parseCategories = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  return String(val)
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
};

export const registerDealer = async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const ownerEmail = data.email.toLowerCase();
    const businessEmail = data.businessEmail.toLowerCase();

    const existingUser = await User.findOne({ email: ownerEmail });
    if (existingUser) {
      return next(new ApiError(409, 'An account with this owner email already exists.'));
    }

    const existingDealer = await Dealer.findOne({ businessEmail });
    if (existingDealer) {
      return next(new ApiError(409, 'A dealer application with this business email already exists.'));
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
      businessEmail,
      businessPhone: data.businessPhone,
      ownerName: data.ownerName,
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
      name: data.ownerName,
      email: ownerEmail,
      phone: data.phone,
      password: data.password,
      role: 'GIFTING_DEALER',
      dealerId: dealer._id,
      isEmailVerified: false,
      isActive: true,
      accountStatus: 'PENDING_VERIFICATION',
    });

    dealer.userId = user._id;
    await dealer.save();

    await notifySuperAdminsOfDealer(dealer);
    const devVerificationToken = await issueEmailVerification(user);

    logSecurityEvent('DEALER_REGISTERED_PENDING', {
      userId: user._id.toString(),
      dealerId: dealer._id.toString(),
    });

    res.status(201).json({
      success: true,
      requiresEmailVerification: true,
      email: user.email,
      verificationStatus: dealer.verificationStatus,
      message:
        'Dealer application submitted. Verify your email while our team reviews your business documents.',
      ...(process.env.NODE_ENV !== 'production' ? { devVerificationToken } : {}),
    });
  } catch (err) {
    next(err);
  }
};

export const getDealerVerificationStatus = async (req, res, next) => {
  try {
    if (!req.user.dealerId) {
      return next(new ApiError(404, 'No dealer profile linked to this user.'));
    }
    const dealer = await Dealer.findById(req.user.dealerId).select('-verificationDocuments.storagePath');
    if (!dealer) return next(new ApiError(404, 'Dealer profile not found'));

    res.status(200).json({
      success: true,
      dealer: {
        _id: dealer._id,
        businessName: dealer.businessName,
        businessType: dealer.businessType,
        businessEmail: dealer.businessEmail,
        verificationStatus: dealer.verificationStatus,
        reviewNotes: dealer.reviewNotes,
        approvedAt: dealer.approvedAt,
        createdAt: dealer.createdAt,
        documentsCount: dealer.verificationDocuments?.length || 0,
      },
    });
  } catch (err) {
    next(err);
  }
};
