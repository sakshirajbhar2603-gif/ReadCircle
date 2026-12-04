import mongoose, { Schema, type Document } from 'mongoose';
import type { AccountStatus, UserPreferences, UserRole } from '../../src/types/readcircle.ts';

export interface UserDoc extends Document {
  id: string;
  displayName: string;
  email: string;
  passwordHash: string | null;
  bio: string;
  city: string;
  interestsLabel: string;
  avatarUrl: string;
  role: UserRole;
  status: AccountStatus;
  emailVerified: boolean;
  verificationCodeHash: string | null;
  verificationExpiresAt: Date | null;
  resetCodeHash: string | null;
  resetExpiresAt: Date | null;
  preferences: UserPreferences;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    displayName: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    passwordHash: { type: String, default: null },
    bio: { type: String, default: '', maxlength: 400 },
    city: { type: String, default: 'India', maxlength: 80 },
    interestsLabel: { type: String, default: 'Literary Fiction', maxlength: 120 },
    avatarUrl: { type: String, default: '', maxlength: 1024 },
    role: { type: String, enum: ['reader', 'moderator', 'admin'], default: 'reader' },
    status: {
      type: String,
      enum: ['pending', 'active', 'suspended', 'deleted'],
      default: 'pending',
    },
    emailVerified: { type: Boolean, default: false },
    verificationCodeHash: { type: String, default: null },
    verificationExpiresAt: { type: Date, default: null },
    resetCodeHash: { type: String, default: null },
    resetExpiresAt: { type: Date, default: null },
    preferences: {
      publicShelves: { type: Boolean, default: true },
      hideSpoilersByDefault: { type: Boolean, default: true },
    },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'users' }
);

userSchema.index({ email: 1, status: 1 });
userSchema.index({ status: 1, role: 1 });

export const UserModel = mongoose.model<UserDoc>('User', userSchema);
