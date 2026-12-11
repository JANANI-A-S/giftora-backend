import mongoose from 'mongoose';

const supplierSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Supplier name is required'],
      trim: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      default: 'India',
    },
    sustainabilitySummary: {
      type: String,
      default: 'Uses verified natural, recycled, or low-impact materials.',
    },
    rating: {
      type: Number,
      default: 4.6,
      min: 1,
      max: 5,
    },
    onTimeDeliveryRate: {
      type: Number,
      default: 96,
      min: 0,
      max: 100,
    },
    leadTimeDays: {
      type: Number,
      default: 5,
      min: 1,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Supplier', supplierSchema);
