import { ApiError } from '../utils/ApiError.js';

export const requireAccountType = (...allowedAccountTypes) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    // ADMIN has platform-wide authority across corporate & dealer modules unless restricted by isAdmin
    if (req.user.role === 'ADMIN') {
      return next();
    }
    if (!req.user.accountType || !allowedAccountTypes.includes(req.user.accountType)) {
      return next(
        new ApiError(
          403,
          `Access denied. Account type '${req.user.accountType || 'NONE'}' cannot access this endpoint.`
        )
      );
    }
    next();
  };
};

export const isCorporateUser = requireAccountType('CORPORATE_COMPANY');
export const isDealerUser = requireAccountType('GIFTING_BUSINESS_DEALER');
