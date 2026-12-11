import mongoose from 'mongoose';

const hamperItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: String,
    unitPrice: Number,
    quantity: {
      type: Number,
      default: 1,
      min: 1,
    },
  },
  { _id: false }
);

const hamperSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      default: 'Custom Corporate Hamper',
    },
    theme: {
      type: String,
      trim: true,
      default: 'Sustainable Luxury',
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    products: [hamperItemSchema],
    packaging: {
      type: String,
      default: 'Recycled Kraft Box',
    },
    packagingCost: {
      type: Number,
      default: 45,
      min: 0,
    },
    giftMessage: {
      type: String,
      trim: true,
      default: '',
    },
    companyLogo: {
      type: String,
      default: '',
    },
    budgetLimit: {
      type: Number,
      default: 0,
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    sustainabilityScore: {
      type: Number,
      default: 80,
      min: 0,
      max: 100,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Hamper', hamperSchema);
