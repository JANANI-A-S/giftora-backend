import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    department: {
      type: String,
      trim: true,
      default: 'General',
    },
    designation: {
      type: String,
      trim: true,
      default: 'Team Member',
    },
    birthday: {
      type: Date,
      default: null,
    },
    workAnniversary: {
      type: Date,
      default: null,
    },
    deliveryCity: {
      type: String,
      trim: true,
      default: 'Bengaluru',
    },
    assignedGifts: [
      {
        title: String,
        occasion: String,
        status: { type: String, default: 'Scheduled' },
        assignedAt: { type: Date, default: Date.now },
      },
    ],
    giftRequests: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        occasion: String,
        notes: String,
        status: { type: String, enum: ['Pending', 'Approved', 'Declined'], default: 'Pending' },
        requestedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

employeeSchema.index({ companyId: 1, email: 1 }, { unique: true });

export default mongoose.model('Employee', employeeSchema);
