import mongoose, { Document, Schema } from 'mongoose';

export type SwapStatus = 'planned' | 'saved' | 'completed' | 'removed';

export interface SwapSelection {
  id: string;
  status: SwapStatus;
  projectedSavingsKg: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface EcoTipAction {
  id: string;
  bookmark: boolean;
  like: boolean;
  completed: boolean;
  updatedAt: Date;
}

/**
 * User Preference Document
 * One document per user holding account-specific, persisted swap selections
 * and eco-tip interactions (bookmarks / likes / completions). This keeps the
 * shared demo account isolated from real user accounts because every record is
 * scoped to a single userId.
 */
export interface IUserPreference extends Document {
  userId: mongoose.Types.ObjectId;
  swaps: SwapSelection[];
  ecoTipActions: EcoTipAction[];
  createdAt: Date;
  updatedAt: Date;
}

const swapSelectionSchema = new Schema<SwapSelection>(
  {
    id: { type: String, required: true, trim: true },
    status: {
      type: String,
      required: true,
      enum: ['planned', 'saved', 'completed', 'removed'],
      default: 'planned',
    },
    projectedSavingsKg: { type: Number, default: null },
  },
  { _id: false, timestamps: true }
);

const ecoTipActionSchema = new Schema<EcoTipAction>(
  {
    id: { type: String, required: true, trim: true },
    bookmark: { type: Boolean, default: false },
    like: { type: Boolean, default: false },
    completed: { type: Boolean, default: false },
  },
  { _id: false, timestamps: true }
);

const userPreferenceSchema = new Schema<IUserPreference>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    swaps: { type: [swapSelectionSchema], default: [] },
    ecoTipActions: { type: [ecoTipActionSchema], default: [] },
  },
  { timestamps: true }
);

const UserPreference = mongoose.model<IUserPreference>('UserPreference', userPreferenceSchema);

export default UserPreference;
