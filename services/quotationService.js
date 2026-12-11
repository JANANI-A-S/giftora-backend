import Product from '../Models/Product.js';
import Quotation from '../Models/Quotation.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateOrderTotals } from './pricingService.js';

export const generateQuotationNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `QT-${datePart}-${randomPart}`;
};

export const buildAndCreateQuotation = async ({
  companyId,
  requestedBy,
  occasion,
  items,
  shippingCity = 'Bengaluru',
  validityDays = 15,
  notes = '',
}) => {
  const productIds = items.map((i) => i.productId);
  const dbProducts = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(dbProducts.map((p) => [p._id.toString(), p]));

  const resolvedItems = items.map((item) => {
    const prod = productMap.get(item.productId.toString());
    if (!prod) {
      throw new ApiError(404, `Product ${item.productId} not found`);
    }
    return { product: prod, quantity: item.quantity };
  });

  const totals = calculateOrderTotals({ resolvedItems, shippingCity, gstRate: 18 });
  const validityDate = new Date();
  validityDate.setDate(validityDate.getDate() + validityDays);

  const quotation = await Quotation.create({
    quotationNumber: generateQuotationNumber(),
    companyId,
    requestedBy,
    occasion,
    products: totals.lineItems,
    quantity: totals.totalQuantity,
    subtotal: totals.subtotal,
    discountPercent: totals.discountPercent,
    discount: totals.discount,
    gstRate: totals.gstRate,
    gstAmount: totals.gstAmount,
    shippingCost: totals.shippingCost,
    grandTotal: totals.grandTotal,
    validityDate,
    notes,
    status: 'Sent',
  });

  return quotation;
};
