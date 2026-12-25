import mongoose from 'mongoose';

const centerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    address: { type: String, required: true },
    phone: { type: String, default: '' },
    acceptedCategories: [{ type: String }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const RecyclingCenter = mongoose.models.RecyclingCenter || mongoose.model('RecyclingCenter', centerSchema);
