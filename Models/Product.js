import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      index: 'text',
    },
    slug: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    categoryName: {
      type: String,
      trim: true,
      default: '',
    },
    images: {
      type: [String],
      default: [],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: 1,
      index: true,
    },
    stock: {
      type: Number,
      required: true,
      default: 100,
      min: 0,
    },
    lowStockThreshold: {
      type: Number,
      default: 50,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      default: null,
    },
    materials: {
      type: [String],
      default: [],
    },
    packaging: {
      type: String,
      default: 'Recycled Kraft Box',
    },
    ecoScore: {
      type: Number,
      default: 80,
      min: 0,
      max: 100,
      index: true,
    },
    carbonFootprintEstimate: {
      type: Number,
      default: 1.2,
      min: 0,
    },
    recyclable: {
      type: Boolean,
      default: true,
    },
    biodegradable: {
      type: Boolean,
      default: false,
    },
    availability: {
      type: String,
      enum: ['In Stock', 'Low Stock', 'Made to Order', 'Out of Stock'],
      default: 'In Stock',
      index: true,
    },
    occasions: {
      type: [String],
      default: ['Corporate Gifting'],
    },
    recipientTypes: {
      type: [String],
      default: ['Employees', 'Clients'],
    },
    popularityCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

productSchema.pre('save', function () {
  if (this.stock === 0) {
    this.availability = 'Out of Stock';
  } else if (this.stock <= this.lowStockThreshold && this.availability === 'In Stock') {
    this.availability = 'Low Stock';
  } else if (this.stock > this.lowStockThreshold && this.availability === 'Low Stock') {
    this.availability = 'In Stock';
  }
});

export default mongoose.model('Product', productSchema);
