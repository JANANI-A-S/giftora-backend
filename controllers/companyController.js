import Company from '../Models/Company.js';
import User from '../Models/User.js';
import { ApiError } from '../utils/ApiError.js';

export const getCompanies = async (req, res, next) => {
  try {
    const query =
      req.user.role === 'ADMIN'
        ? {}
        : { _id: req.user.companyId };
    const companies = await Company.find(query).sort({ createdAt: -1 });
    res.status(200).json({ success: true, companies });
  } catch (err) {
    next(err);
  }
};

export const createCompany = async (req, res, next) => {
  try {
    const company = await Company.create({
      ...req.validatedBody,
      createdBy: req.user._id,
    });
    if (!req.user.companyId) {
      await User.findByIdAndUpdate(req.user._id, { companyId: company._id });
    }
    res.status(201).json({ success: true, company });
  } catch (err) {
    next(err);
  }
};

export const getCompanyById = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id).populate('employees');
    if (!company) return next(new ApiError(404, 'Company not found'));

    if (
      req.user.role !== 'ADMIN' &&
      req.user.companyId?.toString() !== company._id.toString()
    ) {
      return next(new ApiError(403, 'Unauthorized to view this company'));
    }
    res.status(200).json({ success: true, company });
  } catch (err) {
    next(err);
  }
};

export const updateCompany = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) return next(new ApiError(404, 'Company not found'));

    if (
      req.user.role !== 'ADMIN' &&
      req.user.companyId?.toString() !== company._id.toString()
    ) {
      return next(new ApiError(403, 'Unauthorized to update this company'));
    }

    const allowed = [
      'companyName',
      'email',
      'phone',
      'gstNumber',
      'industry',
      'annualGiftingBudget',
      'billingAddress',
      'deliveryAddresses',
      'logo',
    ];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) company[field] = req.body[field];
    });
    if (req.file) {
      company.logo = `/uploads/${req.file.filename}`;
    }

    await company.save();
    res.status(200).json({ success: true, company });
  } catch (err) {
    next(err);
  }
};

export const addDeliveryAddress = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) return next(new ApiError(404, 'Company not found'));
    company.deliveryAddresses.push(req.body);
    await company.save();
    res.status(200).json({ success: true, company });
  } catch (err) {
    next(err);
  }
};
