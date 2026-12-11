import User from '../Models/User.js';
import RefreshSession from '../Models/RefreshSession.js';
import Dealer from '../Models/Dealer.js';
import { verifyAccessToken } from '../services/tokenService.js';
import { ApiError } from '../utils/ApiError.js';

export const protect = async (req, res, next) => {
  try {
    const token = req.cookies?.giftora_access;
    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please sign in.'));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      return next(new ApiError(401, 'Access token expired or invalid.'));
    }

    if (decoded.sid) {
      const session = await RefreshSession.findOne({ sessionId: decoded.sid }).select('revokedAt expiresAt');
      if (!session || session.revokedAt || session.expiresAt < new Date()) {
        return next(new ApiError(401, 'Session revoked or expired. Please sign in again.'));
      }
    }

    const user = await User.findById(decoded.sub).select('-password');
    if (!user) {
      return next(new ApiError(401, 'User account not found.'));
    }
    if (!user.isActive || user.accountStatus === 'SUSPENDED') {
      return next(new ApiError(403, 'Account is suspended. Contact platform support.'));
    }

    req.user = user;
    req.sessionId = decoded.sid;

    if (user.accountType === 'GIFTING_BUSINESS_DEALER' && user.dealerId) {
      req.dealer = await Dealer.findById(user.dealerId);
    }

    next();
  } catch {
    return next(new ApiError(401, 'Authentication verification failed.'));
  }
};
