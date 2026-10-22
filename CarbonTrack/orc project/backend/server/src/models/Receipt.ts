import mongoose, { Document, Schema } from 'mongoose';

/**
 * Purchased Item Interface (Embedded in Receipt)
 */
export interface IReceiptItem {
  name: string;
  normalizedName: string;
  quantity: number;
  quantityEstimated: boolean;
  unit: string;
  unitAmount: number | null;
  price: number;
  category: string;
  matchedProduct: string;
  carbonFactor: number | null;
  matchingConfidence: number;
  carbonFootprint: number | null; // kg CO2e (null when the estimate needs review)
  reviewReason: string | null;
}

/**
 * Receipt Document Interface
 * Represents a purchase transaction with carbon footprint calculation
 */
export interface IReceipt extends Document {
  userId: mongoose.Types.ObjectId;
  merchant: string;
  date: Date;
  total: number;
  currency: string;
  category: string;
  items: IReceiptItem[];
  totalCarbonFootprint: number | null; // kg CO2e
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Receipt Item Schema (Embedded)
 */
const receiptItemSchema = new Schema<IReceiptItem>(
  {
    name: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
    },
    normalizedName: { type: String, required: true, trim: true },
    quantity: {
      type: Number,
      required: [true, 'Item quantity is required'],
      min: [0.01, 'Quantity must be greater than 0'],
    },
    quantityEstimated: { type: Boolean, required: true, default: false },
    unit: { type: String, required: true, default: 'unit', trim: true },
    unitAmount: { type: Number, default: null },
    price: {
      type: Number,
      required: [true, 'Item price is required'],
      min: [0, 'Price cannot be negative'],
    },
    category: {
      type: String,
      required: [true, 'Item category is required'],
      trim: true,
      lowercase: true,
    },
    matchedProduct: { type: String, required: true, trim: true },
    carbonFactor: { type: Number, default: null },
    matchingConfidence: { type: Number, required: true, min: 0, max: 1 },
    reviewReason: { type: String, default: null },
    carbonFootprint: {
      type: Number,
      default: null,
    },
  },
  { _id: false } // Don't create separate _id for embedded items
);

/**
 * Receipt Schema
 */
const receiptSchema = new Schema<IReceipt>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true, // Index for faster queries by user
    },
    merchant: {
      type: String,
      required: [true, 'Merchant name is required'],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'Receipt date is required'],
      index: true, // Index for date range queries
    },
    total: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: [0, 'Total cannot be negative'],
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Receipt category is required'],
      trim: true,
      lowercase: true,
      enum: {
        values: [
          'groceries', 'transport', 'electronics', 'clothing', 'dining', 'utilities', 'other',
          'dairy', 'meat', 'beverages', 'grains', 'fruits', 'vegetables',
        ],
        message: '{VALUE} is not a valid category',
      },
    },
    items: {
      type: [receiptItemSchema],
      required: [true, 'Receipt must contain at least one item'],
      validate: {
        validator: function (items: IReceiptItem[]) {
          return items && items.length > 0;
        },
        message: 'Receipt must contain at least one item',
      },
    },
    totalCarbonFootprint: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt
  }
);

// Index for efficient querying
receiptSchema.index({ userId: 1, date: -1 });
receiptSchema.index({ userId: 1, category: 1 });

const Receipt = mongoose.model<IReceipt>('Receipt', receiptSchema);

export default Receipt;
