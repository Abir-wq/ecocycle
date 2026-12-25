import mongoose from 'mongoose';

// Mirrors the Better Auth `user` collection (created and managed by Better Auth in the Next.js app).
const userSchema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, lowercase: true, trim: true },
    emailVerified: Boolean,
    image: String,
    role: { type: String, enum: ['admin', 'operator', 'customer'], default: 'customer' },
    phone: String,
    address: String,
    isActive: { type: Boolean, default: true },
  },
  { collection: 'user', timestamps: true, strict: false, versionKey: false }
);

export const User = mongoose.models.User || mongoose.model('User', userSchema);
