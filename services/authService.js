import EmailVerification from '../Models/EmailVerification.js';
import PasswordReset from '../Models/PasswordReset.js';
import User from '../Models/User.js';
import { generateRandomToken, hashToken } from '../utils/hashToken.js';
import { sendEmail } from './emailService.js';
import { ApiError } from '../utils/ApiError.js';

export const issueEmailVerification = async (user) => {
  const rawToken = generateRandomToken(24);
  await EmailVerification.create({
    userId: user._id,
    tokenHash: hashToken(rawToken),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const clientUrl = process.env.CLIENT_URL?.split(',')[0]?.trim() || 'http://localhost:5173';
  const verifyLink = `${clientUrl}/verify-email?token=${rawToken}`;

  await sendEmail({
    to: user.email,
    subject: 'Verify your GIFTORA AI email address',
    text: `Hello ${user.name}, verify your email by visiting: ${verifyLink}`,
    html: `<p>Hello <strong>${user.name}</strong>,</p><p>Click <a href="${verifyLink}">here to verify your GIFTORA AI account</a>.</p>`,
  });

  return rawToken;
};

export const consumeEmailVerification = async (rawToken) => {
  const tokenHash = hashToken(rawToken);
  const record = await EmailVerification.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!record) {
    throw new ApiError(400, 'Verification token is invalid or has expired.');
  }

  record.usedAt = new Date();
  await record.save();

  const user = await User.findById(record.userId);
  if (!user) throw new ApiError(404, 'User not found');

  user.isEmailVerified = true;
  if (user.accountStatus === 'PENDING_VERIFICATION') {
    user.accountStatus = 'ACTIVE';
  }
  await user.save({ validateBeforeSave: false });
  return user;
};

export const issuePasswordReset = async (user) => {
  const rawToken = generateRandomToken(24);
  await PasswordReset.create({
    userId: user._id,
    tokenHash: hashToken(rawToken),
    expiresAt: new Date(Date.now() + 30 * 60 * 1000),
  });

  const clientUrl = process.env.CLIENT_URL?.split(',')[0]?.trim() || 'http://localhost:5173';
  const resetLink = `${clientUrl}/reset-password?token=${rawToken}`;

  await sendEmail({
    to: user.email,
    subject: 'GIFTORA AI — Password Reset Request',
    text: `Reset your password (valid for 30 minutes): ${resetLink}`,
  });

  return rawToken;
};

export const consumePasswordReset = async (rawToken, newPassword) => {
  const tokenHash = hashToken(rawToken);
  const record = await PasswordReset.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!record) {
    throw new ApiError(400, 'Password reset token is invalid or has expired.');
  }

  const user = await User.findById(record.userId).select('+password');
  if (!user) throw new ApiError(404, 'User not found');

  user.password = newPassword;
  await user.save();

  record.usedAt = new Date();
  await record.save();
  return user;
};

export const formatSafeUser = (userDoc, dealerDoc = null) => {
  return {
    _id: userDoc._id,
    name: userDoc.name,
    email: userDoc.email,
    phone: userDoc.phone || '',
    authProvider: userDoc.authProvider || 'LOCAL',
    role: userDoc.role,
    accountType: userDoc.role === 'ADMIN' ? null : userDoc.accountType || null,
    companyId: userDoc.companyId || null,
    dealerId: userDoc.dealerId || null,
    dealerVerificationStatus: dealerDoc?.verificationStatus || null,
    isEmailVerified: Boolean(userDoc.isEmailVerified),
    isActive: Boolean(userDoc.isActive),
    accountStatus: userDoc.accountStatus,
    wishlist: userDoc.wishlist || [],
    createdAt: userDoc.createdAt,
  };
};
