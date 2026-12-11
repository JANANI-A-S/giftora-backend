import mongoose from 'mongoose';

const giftEventSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    eventType: {
      type: String,
      enum: ['Birthday', 'Work Anniversary', 'Corporate Festival', 'Business Event', 'Onboarding Cohort'],
      required: true,
    },
    eventDate: {
      type: Date,
      required: true,
      index: true,
    },
    recipientCount: {
      type: Number,
      default: 10,
      min: 1,
    },
    estimatedBudgetPerPerson: {
      type: Number,
      default: 800,
      min: 0,
    },
    reminderDaysBefore: {
      type: Number,
      default: 7,
    },
    notes: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['Planned', 'Quotation Requested', 'Ordered', 'Completed'],
      default: 'Planned',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

export default mongoose.model('GiftEvent', giftEventSchema);
