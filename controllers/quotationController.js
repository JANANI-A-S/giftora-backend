import Quotation from '../Models/Quotation.js';
import Company from '../Models/Company.js';
import { ApiError } from '../utils/ApiError.js';
import { buildAndCreateQuotation } from '../services/quotationService.js';
import { streamQuotationPDF } from '../services/pdfService.js';
import { createNotification } from '../services/notificationService.js';

export const createQuotation = async (req, res, next) => {
  try {
    const companyId = req.validatedBody.companyId || req.user.companyId;
    if (!companyId) {
      return next(new ApiError(400, 'A corporate company profile is required to issue a quotation.'));
    }

    const quotation = await buildAndCreateQuotation({
      companyId,
      requestedBy: req.user._id,
      occasion: req.validatedBody.occasion,
      items: req.validatedBody.items,
      shippingCity: req.validatedBody.shippingCity,
      validityDays: req.validatedBody.validityDays,
      notes: req.validatedBody.notes,
    });

    await createNotification({
      userId: req.user._id,
      companyId,
      type: 'QUOTATION',
      title: `Quotation ${quotation.quotationNumber} Generated`,
      message: `Grand Total: INR ${quotation.grandTotal.toLocaleString('en-IN')} (${quotation.quantity} units).`,
      link: '/dashboard/quotations',
    });

    res.status(201).json({ success: true, quotation });
  } catch (err) {
    next(err);
  }
};

export const getQuotations = async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'ADMIN' || req.user.accountType === 'GIFTING_BUSINESS_DEALER'
        ? {}
        : { companyId: req.user.companyId };
    const quotations = await Quotation.find(filter)
      .populate('companyId', 'companyName email gstNumber')
      .populate('requestedBy', 'name email')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, quotations });
  } catch (err) {
    next(err);
  }
};

export const getQuotationById = async (req, res, next) => {
  try {
    const quotation = await Quotation.findById(req.params.id)
      .populate('companyId')
      .populate('requestedBy', 'name email');
    if (!quotation) return next(new ApiError(404, 'Quotation not found'));

    if (
      req.user.role !== 'ADMIN' &&
      req.user.accountType !== 'GIFTING_BUSINESS_DEALER' &&
      quotation.companyId?._id?.toString() !== req.user.companyId?.toString()
    ) {
      return next(new ApiError(403, 'Unauthorized to access this quotation'));
    }
    res.status(200).json({ success: true, quotation });
  } catch (err) {
    next(err);
  }
};

export const updateQuotation = async (req, res, next) => {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) return next(new ApiError(404, 'Quotation not found'));
    if (['Approved', 'Converted'].includes(quotation.status)) {
      return next(new ApiError(400, 'Approved or converted quotations cannot be edited.'));
    }
    if (req.body.notes !== undefined) quotation.notes = req.body.notes;
    if (req.body.occasion !== undefined) quotation.occasion = req.body.occasion;
    if (req.body.status && ['Draft', 'Sent', 'Rejected'].includes(req.body.status)) {
      quotation.status = req.body.status;
    }
    await quotation.save();
    res.status(200).json({ success: true, quotation });
  } catch (err) {
    next(err);
  }
};

export const approveQuotation = async (req, res, next) => {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) return next(new ApiError(404, 'Quotation not found'));

    if (
      req.user.role !== 'ADMIN' &&
      quotation.companyId?.toString() !== req.user.companyId?.toString()
    ) {
      return next(new ApiError(403, 'Unauthorized to approve this quotation'));
    }

    quotation.status = 'Approved';
    quotation.approvedBy = req.user._id;
    quotation.approvedAt = new Date();
    await quotation.save();

    await createNotification({
      userId: quotation.requestedBy,
      companyId: quotation.companyId,
      type: 'QUOTATION',
      title: `Quotation ${quotation.quotationNumber} Approved`,
      message: 'Ready to convert into a bulk order.',
      link: '/dashboard/quotations',
    });

    res.status(200).json({ success: true, quotation });
  } catch (err) {
    next(err);
  }
};

export const downloadQuotationPDF = async (req, res, next) => {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) return next(new ApiError(404, 'Quotation not found'));

    if (
      req.user.role !== 'ADMIN' &&
      quotation.companyId?.toString() !== req.user.companyId?.toString()
    ) {
      return next(new ApiError(403, 'Unauthorized to download this quotation'));
    }

    const company = await Company.findById(quotation.companyId);
    return streamQuotationPDF(res, quotation, company);
  } catch (err) {
    next(err);
  }
};
