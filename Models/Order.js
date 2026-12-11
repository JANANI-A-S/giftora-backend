import mongoose from 'mongoose';

export const ORDER_STATUSES = [
  'Pending',
  'Quotation Approved',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: String,
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const deliveryAllocationSchema = new mongoose.Schema(
  {
    label: String,
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: String,
    postalCode: String,
    allocatedUnits: { type: Number, required: true, min: 1 },
    trackingCode: { type: String, default: '' },
    carrier: { type: String, default: 'BlueDart EcoLogistics' },
  },
  { _id: true }
);

const statusTimelineSchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    note: String,
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    placedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    quotationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quotation',
      default: null,
    },
    items: {
      type: [orderItemSchema],
      required: true,
    },
    deliveryAddresses: {
      type: [deliveryAllocationSchema],
      default: [],
    },
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    gstAmount: { type: Number, required: true },
    shippingCost: { type: Number, default: 0 },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Pending', 'Paid', 'Partially Refunded', 'Refunded'],
      default: 'Unpaid',
      index: true,
    },
    orderStatus: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Pending',
      index: true,
    },
    trackingInformation: {
      carrier: { type: String, default: 'Delhivery B2B Surface' },
      trackingNumber: { type: String, default: '' },
      estimatedDelivery: { type: Date, default: null },
    },
    timeline: [statusTimelineSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
