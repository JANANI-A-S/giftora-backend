import User from '../Models/User.js';
import { ApiError } from '../utils/ApiError.js';

export const getUsers = async (req, res, next) => {
  try {
    const { role, accountType, search } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (accountType) filter.accountType = accountType;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    const users = await User.find(filter)
      .populate('companyId', 'companyName')
      .populate('dealerId', 'businessName verificationStatus')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, users });
  } catch (err) {
    next(err);
  }
};

export const updateUserRoleOrStatus = async (req, res, next) => {
  try {
    const { role, isActive } = req.body;
    const target = await User.findById(req.params.id);
    if (!target) return next(new ApiError(404, 'User not found'));

    if (role && req.user.role !== 'ADMIN') {
      return next(new ApiError(403, 'Only Admin can reassign user roles.'));
    }
    if (role && ['ADMIN', 'USER'].includes(role)) {
      target.role = role;
      if (role === 'ADMIN') target.accountType = null;
    }
    if (typeof isActive === 'boolean') {
      target.isActive = isActive;
      target.accountStatus = isActive ? 'ACTIVE' : 'SUSPENDED';
    }

    await target.save({ validateBeforeSave: false });
    res.status(200).json({ success: true, user: target });
  } catch (err) {
    next(err);
  }
};

export const createAdminUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return next(new ApiError(409, 'Email already registered.'));

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: 'ADMIN',
      accountType: null,
      isEmailVerified: true,
      accountStatus: 'ACTIVE',
    });
    res.status(201).json({
      success: true,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, accountType: null },
    });
  } catch (err) {
    next(err);
  }
};
