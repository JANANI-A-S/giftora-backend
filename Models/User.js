import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const USER_ROLES = ['ADMIN', 'USER'];
export const ACCOUNT_TYPES = ['CORPORATE_COMPANY', 'GIFTING_BUSINESS_DEALER'];
export const AUTH_PROVIDERS = ['LOCAL', 'GOOGLE', 'HYBRID'];
export const ACCOUNT_STATUSES = ['ACTIVE', 'PENDING_VERIFICATION', 'SUSPENDED'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    password: {
      type: String,
      required: function () {
        return this.authProvider === 'LOCAL';
      },
      minlength: 8,
      select: false,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    authProvider: {
      type: String,
      enum: AUTH_PROVIDERS,
      default: 'LOCAL',
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'USER',
      required: true,
      index: true,
    },
    accountType: {
      type: String,
      enum: [...ACCOUNT_TYPES, null],
      default: null,
      index: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    dealerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dealer',
      default: null,
      index: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    accountStatus: {
      type: String,
      enum: ACCOUNT_STATUSES,
      default: 'PENDING_VERIFICATION',
      index: true,
    },
    wishlist: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
      },
    ],
  },
  { timestamps: true }
);

userSchema.pre('validate', function () {
  if (this.role === 'ADMIN') {
    this.accountType = null;
  }
});

userSchema.pre('save', async function () {
  if (!this.password || !this.isModified('password')) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model('User', userSchema);
