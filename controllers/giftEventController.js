import GiftEvent from '../Models/GiftEvent.js';
import { ApiError } from '../utils/ApiError.js';

export const getGiftEvents = async (req, res, next) => {
  try {
    const filter = req.user.role === 'ADMIN'
      ? {}
      : { companyId: req.user.companyId };
    const events = await GiftEvent.find(filter).sort({ eventDate: 1 });
    res.status(200).json({ success: true, events });
  } catch (err) {
    next(err);
  }
};

export const createGiftEvent = async (req, res, next) => {
  try {
    const companyId = req.body.companyId || req.user.companyId;
    if (!companyId) return next(new ApiError(400, 'Company ID is required'));
    const event = await GiftEvent.create({
      ...req.body,
      companyId,
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, event });
  } catch (err) {
    next(err);
  }
};

export const deleteGiftEvent = async (req, res, next) => {
  try {
    await GiftEvent.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Event removed' });
  } catch (err) {
    next(err);
  }
};
