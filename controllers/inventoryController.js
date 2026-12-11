import Product from '../Models/Product.js';
import { getLowStockProducts, adjustProductStock } from '../services/inventoryService.js';
import { ApiError } from '../utils/ApiError.js';

export const getInventoryOverview = async (req, res, next) => {
  try {
    const [products, lowStock] = await Promise.all([
      Product.find().populate('category', 'name').populate('supplierId', 'name').sort({ stock: 1 }),
      getLowStockProducts(),
    ]);
    res.status(200).json({
      success: true,
      inventory: products,
      lowStockAlerts: lowStock,
    });
  } catch (err) {
    next(err);
  }
};

export const updateStock = async (req, res, next) => {
  try {
    const { delta } = req.body;
    const updated = await adjustProductStock(req.params.productId, delta);
    if (!updated) return next(new ApiError(404, 'Product not found'));
    res.status(200).json({ success: true, product: updated });
  } catch (err) {
    next(err);
  }
};
