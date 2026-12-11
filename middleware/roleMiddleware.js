import { ApiError } from '../utils/ApiError.js';

export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Access denied. Role '${req.user.role}' is not authorized for this resource.`
        )
      );
    }
    next();
  };
};

export const isAdmin = authorizeRoles('ADMIN');
export const isSuperAdmin = authorizeRoles('ADMIN');
export const isUser = authorizeRoles('USER');
