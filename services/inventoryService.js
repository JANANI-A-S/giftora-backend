import Product from '../Models/Product.js';

export const getLowStockProducts = async () => {
  return Product.find({
    $expr: { $lte: ['$stock', '$lowStockThreshold'] },
  })
    .populate('category', 'name')
    .populate('supplierId', 'name email')
    .sort({ stock: 1 });
};

export const adjustProductStock = async (productId, delta) => {
  const product = await Product.findById(productId);
  if (!product) return null;
  product.stock = Math.max(0, product.stock + Number(delta));
  await product.save();
  return product;
};
