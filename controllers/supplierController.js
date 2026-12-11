import Supplier from '../Models/Supplier.js';
import { ApiError } from '../utils/ApiError.js';

export const getSuppliers = async (req, res, next) => {
  try {
    const suppliers = await Supplier.find().sort({ rating: -1 });
    res.status(200).json({ success: true, suppliers });
  } catch (err) {
    next(err);
  }
};

export const createSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.create(req.body);
    res.status(201).json({ success: true, supplier });
  } catch (err) {
    next(err);
  }
};

export const updateSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!supplier) return next(new ApiError(404, 'Supplier not found'));
    res.status(200).json({ success: true, supplier });
  } catch (err) {
    next(err);
  }
};
