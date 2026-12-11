import Dealer from '../Models/Dealer.js';
import Product from '../Models/Product.js';
import Order from '../Models/Order.js';
import Quotation from '../Models/Quotation.js';
import { ApiError } from '../utils/ApiError.js';

export const getVerificationStatus = async (req, res, next) => {
  try {
    if (!req.user.dealerId) {
      return next(new ApiError(404, 'No dealer profile linked to this account.'));
    }
    const dealer = await Dealer.findById(req.user.dealerId).select('-verificationDocuments.storagePath');
    if (!dealer) return next(new ApiError(404, 'Dealer profile not found'));

    res.status(200).json({
      success: true,
      dealer: {
        _id: dealer._id,
        businessName: dealer.businessName,
        businessType: dealer.businessType,
        businessEmail: dealer.businessEmail,
        verificationStatus: dealer.verificationStatus,
        reviewNotes: dealer.reviewNotes,
        approvedAt: dealer.approvedAt,
        createdAt: dealer.createdAt,
        documentsCount: dealer.verificationDocuments?.length || 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getDealerDashboard = async (req, res, next) => {
  try {
    const [dealer, productsCount, ordersCount, quotesCount] = await Promise.all([
      Dealer.findById(req.user.dealerId).select('-verificationDocuments.storagePath'),
      Product.countDocuments(),
      Order.countDocuments(),
      Quotation.countDocuments(),
    ]);

    res.status(200).json({
      success: true,
      dealer,
      metrics: {
        activeCatalogSkus: productsCount,
        openCorporateOrders: ordersCount,
        activeQuotations: quotesCount,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateDealerProfile = async (req, res, next) => {
  try {
    const allowed = [
      'website',
      'description',
      'productSpecialization',
      'sustainabilityPractices',
      'phone',
    ];
    const dealer = await Dealer.findById(req.user.dealerId);
    if (!dealer) return next(new ApiError(404, 'Dealer profile not found'));

    allowed.forEach((field) => {
      if (req.body[field] !== undefined) dealer[field] = req.body[field];
    });
    await dealer.save();
    res.status(200).json({ success: true, dealer });
  } catch (err) {
    next(err);
  }
};
