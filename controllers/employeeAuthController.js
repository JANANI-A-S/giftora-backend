import User from '../Models/User.js';
import Employee from '../Models/Employee.js';
import Company from '../Models/Company.js';
import Invitation from '../Models/Invitation.js';
import { ApiError } from '../utils/ApiError.js';
import { createCompanyInvitation, validateInvitation } from '../services/invitationService.js';
import { createRefreshSession } from '../services/sessionService.js';
import { setAuthCookies, ensureCsrfCookie } from '../services/cookieService.js';
import { formatSafeUser } from '../services/authService.js';
import { logSecurityEvent } from '../utils/auditLogger.js';

export const inviteEmployee = async (req, res, next) => {
  try {
    if (!req.user.companyId) {
      return next(new ApiError(400, 'HR user is not linked to a registered company.'));
    }

    const { email, department, designation } = req.validatedBody;
    const { invitation, rawToken, inviteLink, company } = await createCompanyInvitation({
      companyId: req.user.companyId,
      email,
      invitedBy: req.user._id,
      department,
      designation,
    });

    logSecurityEvent('EMPLOYEE_INVITED', {
      companyId: req.user.companyId.toString(),
      invitedEmail: invitation.email,
      invitedBy: req.user._id.toString(),
    });

    res.status(201).json({
      success: true,
      message: `Invitation sent to ${invitation.email} for ${company.companyName}.`,
      invitation: {
        _id: invitation._id,
        email: invitation.email,
        invitationCode: invitation.invitationCode,
        department: invitation.department,
        designation: invitation.designation,
        expiresAt: invitation.expiresAt,
        status: invitation.status,
      },
      ...(process.env.NODE_ENV !== 'production' ? { inviteLink, devInvitationToken: rawToken } : {}),
    });
  } catch (err) {
    next(err);
  }
};

export const listCompanyInvitations = async (req, res, next) => {
  try {
    const invitations = await Invitation.find({ companyId: req.user.companyId })
      .sort({ createdAt: -1 })
      .select('-invitationTokenHash');
    res.status(200).json({ success: true, invitations });
  } catch (err) {
    next(err);
  }
};

export const acceptInvitationCheck = async (req, res, next) => {
  try {
    const { token, invitationCode, email } = req.body;
    const invitation = await validateInvitation({ token, invitationCode, email });
    res.status(200).json({
      success: true,
      invitation: {
        email: invitation.email,
        invitationCode: invitation.invitationCode,
        companyName: invitation.companyId?.companyName || 'Corporate Organization',
        department: invitation.department,
        designation: invitation.designation,
        expiresAt: invitation.expiresAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const registerCompanyEmployee = async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const email = data.email.toLowerCase();

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new ApiError(409, 'An account with this work email already exists.'));
    }

    const invitation = await validateInvitation({
      token: data.invitationToken || undefined,
      invitationCode: data.invitationCode || undefined,
      email,
    });

    const user = await User.create({
      name: data.fullName,
      email,
      phone: data.phone,
      password: data.password,
      role: 'COMPANY_EMPLOYEE', // Strict server-assigned role; cannot become HR
      companyId: invitation.companyId._id || invitation.companyId,
      isEmailVerified: true,
      isActive: true,
      accountStatus: 'ACTIVE',
    });

    const employee = await Employee.create({
      userId: user._id,
      companyId: user.companyId,
      name: user.name,
      email: user.email,
      department: invitation.department,
      designation: invitation.designation,
    });

    await Company.findByIdAndUpdate(user.companyId, { $addToSet: { employees: employee._id } });

    invitation.status = 'ACCEPTED';
    invitation.acceptedAt = new Date();
    await invitation.save();

    const { accessToken, refreshToken } = await createRefreshSession({ user, req });
    setAuthCookies(res, { accessToken, refreshToken, rememberMe: true });
    ensureCsrfCookie(req, res);

    const populated = await User.findById(user._id).populate(
      'companyId',
      'companyName GSTIN logo industry'
    );

    logSecurityEvent('EMPLOYEE_REGISTERED_VIA_INVITE', {
      userId: user._id.toString(),
      companyId: user.companyId.toString(),
    });

    res.status(201).json({
      success: true,
      message: 'Employee account activated.',
      user: formatSafeUser(populated || user),
    });
  } catch (err) {
    next(err);
  }
};
