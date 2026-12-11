import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    paymentReference: {
      type: String,
      required: true,
      unique: true,
    },
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    method: {
      type: String,
      enum: ['Corporate NEFT/RTGS', 'Test Card Gateway', 'UPI Corporate', 'Purchase Order Net-30'],
      default: 'Test Card Gateway',
    },
    status: {
      type: String,
      enum: ['Initiated', 'Completed', 'Failed', 'Refund Initiated', 'Refunded'],
      default: 'Initiated',
      index: true,
    },
    mode: {
      type: String,
      default: 'TEST_SANDBOX',
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Payment', paymentSchema);
