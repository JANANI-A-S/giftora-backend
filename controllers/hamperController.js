import Hamper from '../Models/Hamper.js';
import Product from '../Models/Product.js';
import { ApiError } from '../utils/ApiError.js';

const PACKAGING_COSTS = {
  'Recycled Kraft Box': 35,
  'Handwoven Jute Tote': 75,
  'Bamboo Keepsake Crate': 140,
  'Rigid Recycled Linen Box': 95,
};

export const createHamper = async (req, res, next) => {
  try {
    const { name, theme, items, packaging = 'Recycled Kraft Box', giftMessage = '', companyLogo = '', budgetLimit = 0 } =
      req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return next(new ApiError(400, 'Hamper must include at least one product'));
    }

    const productIds = items.map((i) => i.productId);
    const dbProducts = await Product.find({ _id: { $in: productIds } });
    const productMap = new Map(dbProducts.map((p) => [p._id.toString(), p]));

    let itemsTotal = 0;
    let ecoSum = 0;
    let totalCount = 0;

    const resolvedItems = items.map((item) => {
      const prod = productMap.get(item.productId.toString());
      if (!prod) throw new ApiError(404, `Product ${item.productId} not found`);
      const qty = Math.max(1, Number(item.quantity || 1));
      itemsTotal += Number(prod.price) * qty;
      ecoSum += Number(prod.ecoScore || 75) * qty;
      totalCount += qty;
      return {
        productId: prod._id,
        name: prod.name,
        unitPrice: Number(prod.price),
        quantity: qty,
      };
    });

    const packagingCost = PACKAGING_COSTS[packaging] ?? 45;
    const totalPrice = Math.round((itemsTotal + packagingCost) * 100) / 100;
    const sustainabilityScore = Math.round((ecoSum / Math.max(totalCount, 1)) * 10) / 10;

    if (budgetLimit > 0 && totalPrice > Number(budgetLimit)) {
      return next(
        new ApiError(
          400,
          `Hamper total (INR ${totalPrice}) exceeds configured budget limit (INR ${budgetLimit}).`
        )
      );
    }

    const hamper = await Hamper.create({
      name,
      theme,
      companyId: req.user.companyId || null,
      products: resolvedItems,
      packaging,
      packagingCost,
      giftMessage,
      companyLogo,
      budgetLimit,
      totalPrice,
      sustainabilityScore,
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, hamper });
  } catch (err) {
    next(err);
  }
};

export const getHampers = async (req, res, next) => {
  try {
    const filter = req.user.role === 'ADMIN'
      ? {}
      : { $or: [{ createdBy: req.user._id }, { companyId: req.user.companyId }] };
    const hampers = await Hamper.find(filter)
      .populate('products.productId', 'name images price ecoScore')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, hampers });
  } catch (err) {
    next(err);
  }
};

export const getHamperById = async (req, res, next) => {
  try {
    const hamper = await Hamper.findById(req.params.id).populate('products.productId');
    if (!hamper) return next(new ApiError(404, 'Hamper not found'));
    res.status(200).json({ success: true, hamper });
  } catch (err) {
    next(err);
  }
};

export const updateHamper = async (req, res, next) => {
  try {
    const hamper = await Hamper.findById(req.params.id);
    if (!hamper) return next(new ApiError(404, 'Hamper not found'));
    if (
      req.user.role !== 'ADMIN' &&
      hamper.createdBy.toString() !== req.user._id.toString()
    ) {
      return next(new ApiError(403, 'Unauthorized to edit this hamper'));
    }
    Object.assign(hamper, req.body);
    await hamper.save();
    res.status(200).json({ success: true, hamper });
  } catch (err) {
    next(err);
  }
};

export const deleteHamper = async (req, res, next) => {
  try {
    const hamper = await Hamper.findByIdAndDelete(req.params.id);
    if (!hamper) return next(new ApiError(404, 'Hamper not found'));
    res.status(200).json({ success: true, message: 'Hamper deleted' });
  } catch (err) {
    next(err);
  }
};
