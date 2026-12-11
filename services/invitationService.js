import Invitation from '../Models/Invitation.js';
import Company from '../Models/Company.js';
import User from '../Models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { generateInvitationCode, generateRandomToken, hashToken } from '../utils/hashToken.js';
import { sendEmail } from './emailService.js';

export const createCompanyInvitation = async ({
  companyId,
  email,
  invitedBy,
  department = 'General',
  designation = 'Team Member',
  expiresInDays = 7,
}) => {
  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new ApiError(409, 'A user with this email already exists on GIFTORA AI.');
  }

  const company = await Company.findById(companyId);
  if (!company) {
    throw new ApiError(404, 'Associated company not found.');
  }

  // Revoke any older pending invitations for the same email/company
  await Invitation.updateMany(
    { companyId, email: normalizedEmail, status: 'PENDING' },
    { status: 'REVOKED' }
  );

  const rawToken = generateRandomToken(20);
  const invitationCode = generateInvitationCode();
  const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);

  const invitation = await Invitation.create({
    companyId,
    email: normalizedEmail,
    invitationCode,
    invitationTokenHash: hashToken(rawToken),
    invitedBy,
    department,
    designation,
    expiresAt,
    status: 'PENDING',
  });

  const clientUrl = process.env.CLIENT_URL?.split(',')[0]?.trim() || 'http://localhost:5173';
  const inviteLink = `${clientUrl}/register/employee?token=${rawToken}&code=${invitationCode}&email=${encodeURIComponent(
    normalizedEmail
  )}`;

  await sendEmail({
    to: normalizedEmail,
    subject: `You are invited to join ${company.companyName} on GIFTORA AI`,
    text: `Join ${company.companyName} using code ${invitationCode} or link: ${inviteLink}`,
  });

  return { invitation, rawToken, inviteLink, company };
};

export const validateInvitation = async ({ token, invitationCode, email }) => {
  let invitation = null;
  if (token) {
    invitation = await Invitation.findOne({ invitationTokenHash: hashToken(token) }).populate(
      'companyId',
      'companyName industry'
    );
  } else if (invitationCode && email) {
    invitation = await Invitation.findOne({
      invitationCode: invitationCode.toUpperCase().trim(),
      email: email.toLowerCase().trim(),
    }).populate('companyId', 'companyName industry');
  }

  if (!invitation) {
    throw new ApiError(404, 'Invalid company invitation code or token.');
  }
  if (invitation.status === 'ACCEPTED') {
    throw new ApiError(400, 'This company invitation has already been used.');
  }
  if (invitation.status === 'REVOKED') {
    throw new ApiError(400, 'This company invitation has been revoked.');
  }
  if (invitation.expiresAt < new Date()) {
    invitation.status = 'EXPIRED';
    await invitation.save();
    throw new ApiError(400, 'This company invitation has expired.');
  }
  if (email && invitation.email !== email.toLowerCase().trim()) {
    throw new ApiError(400, 'Email does not match the company invitation record.');
  }

  return invitation;
};
