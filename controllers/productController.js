import Product from '../Models/Product.js';
import Category from '../Models/Category.js';
import { ApiError } from '../utils/ApiError.js';

const parseArrayField = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  return String(val)
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
};

export const getProducts = async (req, res, next) => {
  try {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      minEcoScore,
      material,
      occasion,
      availability,
      sort = 'popular',
      page = 1,
      limit = 12,
    } = req.query;

    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { materials: { $regex: search, $options: 'i' } },
      ];
    }
    if (category && category !== 'all') {
      if (category.match(/^[0-9a-fA-F]{24}$/)) {
        filter.category = category;
      } else {
        filter.categoryName = { $regex: `^${category}$`, $options: 'i' };
      }
    }
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (minEcoScore) {
      filter.ecoScore = { $gte: Number(minEcoScore) };
    }
    if (material && material !== 'all') {
      filter.materials = { $regex: material, $options: 'i' };
    }
    if (occasion && occasion !== 'all') {
      filter.occasions = { $regex: occasion, $options: 'i' };
    }
    if (availability && availability !== 'all') {
      filter.availability = availability;
    }

    const sortMap = {
      popular: { popularityCount: -1, ecoScore: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      eco_desc: { ecoScore: -1 },
      newest: { createdAt: -1 },
    };

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(50, Math.max(1, Number(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .populate('supplierId', 'name rating')
        .sort(sortMap[sort] || sortMap.popular)
        .skip(skip)
        .limit(limitNum),
      Product.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      products,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name slug')
      .populate('supplierId', 'name location rating sustainabilitySummary');
    if (!product) return next(new ApiError(404, 'Product not found'));
    res.status(200).json({ success: true, product });
  } catch (err) {
    next(err);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const cat = await Category.findById(data.category);
    if (!cat) return next(new ApiError(404, 'Category not found'));

    const images = data.images || [];
    if (req.file) {
      images.unshift(`/uploads/${req.file.filename}`);
    }

    const slug = `${data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
    const product = await Product.create({
      ...data,
      slug,
      categoryName: cat.name,
      materials: parseArrayField(data.materials),
      occasions: parseArrayField(data.occasions),
      recipientTypes: parseArrayField(data.recipientTypes),
      images,
    });

    res.status(201).json({ success: true, product });
  } catch (err) {
    next(err);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return next(new ApiError(404, 'Product not found'));

    Object.assign(product, req.body);
    if (req.body.materials !== undefined) product.materials = parseArrayField(req.body.materials);
    if (req.body.occasions !== undefined) product.occasions = parseArrayField(req.body.occasions);
    if (req.body.recipientTypes !== undefined) {
      product.recipientTypes = parseArrayField(req.body.recipientTypes);
    }
    if (req.file) {
      product.images = [`/uploads/${req.file.filename}`, ...(product.images || [])];
    }

    await product.save();
    res.status(200).json({ success: true, product });
  } catch (err) {
    next(err);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return next(new ApiError(404, 'Product not found'));
    res.status(200).json({ success: true, message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
};
