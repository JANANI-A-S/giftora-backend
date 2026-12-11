import Order from '../Models/Order.js';
import Product from '../Models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateOrderTotals } from './pricingService.js';

export const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${datePart}-${randomPart}`;
};

export const createBulkOrder = async ({
  companyId,
  placedBy,
  quotationId = null,
  items,
  deliveryAddresses,
}) => {
  const productIds = items.map((i) => i.productId);
  const dbProducts = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(dbProducts.map((p) => [p._id.toString(), p]));

  const resolvedItems = [];
  for (const item of items) {
    const prod = productMap.get(item.productId.toString());
    if (!prod) {
      throw new ApiError(404, `Product ${item.productId} not found`);
    }
    if (prod.stock < item.quantity) {
      throw new ApiError(400, `Insufficient stock for ${prod.name}. Available: ${prod.stock}`);
    }
    resolvedItems.push({ product: prod, quantity: item.quantity });
  }

  const primaryCity = deliveryAddresses[0]?.city || 'Bengaluru';
  const totals = calculateOrderTotals({ resolvedItems, shippingCity: primaryCity, gstRate: 18 });

  // Validate delivery allocation covers requested total units
  const allocatedSum = deliveryAddresses.reduce((sum, a) => sum + Number(a.allocatedUnits || 0), 0);
  if (allocatedSum !== totals.totalQuantity) {
    throw new ApiError(
      400,
      `Delivery allocation (${allocatedSum} units) must match total order quantity (${totals.totalQuantity} units).`
    );
  }

  // Reserve/deduct inventory and track popularity
  for (const { product, quantity } of resolvedItems) {
    product.stock -= quantity;
    product.popularityCount = (product.popularityCount || 0) + quantity;
    await product.save();
  }

  const estDelivery = new Date();
  estDelivery.setDate(estDelivery.getDate() + 7);

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    companyId,
    placedBy,
    quotationId,
    items: totals.lineItems,
    deliveryAddresses: deliveryAddresses.map((addr, idx) => ({
      ...addr,
      trackingCode: `GFT-${Date.now().toString().slice(-6)}-${idx + 1}`,
    })),
    subtotal: totals.subtotal,
    discount: totals.discount,
    gstAmount: totals.gstAmount,
    shippingCost: totals.shippingCost,
    totalAmount: totals.grandTotal,
    paymentStatus: 'Unpaid',
    orderStatus: quotationId ? 'Quotation Approved' : 'Pending',
    trackingInformation: {
      carrier: 'Delhivery B2B EcoFreight',
      trackingNumber: `GFTTRK${Math.floor(100000 + Math.random() * 900000)}`,
      estimatedDelivery: estDelivery,
    },
    timeline: [
      {
        status: quotationId ? 'Quotation Approved' : 'Pending',
        note: quotationId
          ? 'Order initialized from approved corporate quotation.'
          : 'Bulk order submitted and inventory reserved.',
        updatedBy: placedBy,
      },
    ],
  });

  return order;
};
