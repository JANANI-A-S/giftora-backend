import Dealer from '../Models/Dealer.js';
import { ApiError } from '../utils/ApiError.js';
import { updateDealerVerificationStatus } from '../services/dealerVerificationService.js';

export const getDealerApplications = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status ? { verificationStatus: status } : {};
    const dealers = await Dealer.find(filter)
      .select('-verificationDocuments.storagePath')
      .populate('userId', 'name email isEmailVerified accountStatus')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, dealers });
  } catch (err) {
    next(err);
  }
};

export const getDealerApplicationById = async (req, res, next) => {
  try {
    const dealer = await Dealer.findById(req.params.id)
      .select('-verificationDocuments.storagePath')
      .populate('userId', 'name email phone isEmailVerified accountStatus');
    if (!dealer) return next(new ApiError(404, 'Dealer application not found'));
    res.status(200).json({ success: true, dealer });
  } catch (err) {
    next(err);
  }
};

export const approveDealerApplication = async (req, res, next) => {
  try {
    const dealer = await updateDealerVerificationStatus({
      dealerId: req.params.id,
      status: 'APPROVED',
      adminId: req.user._id,
      reviewNotes: req.body?.reviewNotes || 'Business & sustainability credentials verified.',
    });
    res.status(200).json({ success: true, message: 'Dealer approved', dealer });
  } catch (err) {
    next(err);
  }
};

export const rejectDealerApplication = async (req, res, next) => {
  try {
    const dealer = await updateDealerVerificationStatus({
      dealerId: req.params.id,
      status: 'REJECTED',
      adminId: req.user._id,
      reviewNotes: req.body?.reviewNotes || 'Submitted documentation did not meet verification requirements.',
    });
    res.status(200).json({ success: true, message: 'Dealer rejected', dealer });
  } catch (err) {
    next(err);
  }
};

export const suspendDealerApplication = async (req, res, next) => {
  try {
    const dealer = await updateDealerVerificationStatus({
      dealerId: req.params.id,
      status: 'SUSPENDED',
      adminId: req.user._id,
      reviewNotes: req.body?.reviewNotes || 'Account suspended by Super Admin.',
    });
    res.status(200).json({ success: true, message: 'Dealer suspended', dealer });
  } catch (err) {
    next(err);
  }
};
