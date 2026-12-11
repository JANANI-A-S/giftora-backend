import User from '../Models/User.js';
import Company from '../Models/Company.js';
import { ApiError } from '../utils/ApiError.js';
import { issueEmailVerification } from '../services/authService.js';
import { logSecurityEvent } from '../utils/auditLogger.js';

export const registerCompanyHR = async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const email = data.email.toLowerCase();
    const companyEmail = data.companyEmail.toLowerCase();

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new ApiError(409, 'An account with this work email already exists.'));
    }

    const companyDupQuery = [{ companyEmail }];
    if (data.GSTIN) {
      companyDupQuery.push({ GSTIN: data.GSTIN.toUpperCase() });
    }
    const existingCompany = await Company.findOne({ $or: companyDupQuery });
    if (existingCompany) {
      return next(
        new ApiError(
          409,
          'This organization is already registered on GIFTORA AI. Request an invitation from your primary Company HR.'
        )
      );
    }

    const company = await Company.create({
      companyName: data.companyName,
      website: data.website || '',
      companyEmail,
      phone: data.companyPhone,
      GSTIN: data.GSTIN || '',
      address: data.address,
      city: data.city,
      state: data.state,
      pinCode: data.pinCode,
      industry: data.industry,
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

    const user = await User.create({
      name: data.fullName,
      email,
      phone: data.phone,
      password: data.password,
      role: 'COMPANY_HR',
      companyId: company._id,
      isEmailVerified: false,
      isActive: true,
      accountStatus: 'PENDING_VERIFICATION',
    });

    company.primaryHR = user._id;
    await company.save();

    const devVerificationToken = await issueEmailVerification(user);
    logSecurityEvent('COMPANY_HR_REGISTERED', {
      userId: user._id.toString(),
      companyId: company._id.toString(),
    });

    res.status(201).json({
      success: true,
      requiresEmailVerification: true,
      email: user.email,
      message: 'Corporate HR account created. Please verify your email to activate your workspace.',
      ...(process.env.NODE_ENV !== 'production' ? { devVerificationToken } : {}),
    });
  } catch (err) {
    next(err);
  }
};
