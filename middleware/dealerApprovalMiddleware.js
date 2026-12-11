import Dealer from '../Models/Dealer.js';
import { ApiError } from '../utils/ApiError.js';

export const requireApprovedDealer = async (req, res, next) => {
  try {
    if (!req.user || req.user.role === 'ADMIN' || req.user.accountType !== 'GIFTING_BUSINESS_DEALER') {
      return next();
    }

    const dealer = req.dealer || (await Dealer.findById(req.user.dealerId));
    if (!dealer) {
      return next(new ApiError(403, 'Dealer business profile not found.'));
    }

    if (dealer.verificationStatus !== 'APPROVED') {
      return res.status(403).json({
        success: false,
        code: 'DEALER_NOT_APPROVED',
        verificationStatus: dealer.verificationStatus,
        message: `Dealer account is ${dealer.verificationStatus}. Admin approval is required before accessing dealer operations.`,
      });
    }

    req.dealer = dealer;
    next();
  } catch (err) {
    next(err);
  }
};
