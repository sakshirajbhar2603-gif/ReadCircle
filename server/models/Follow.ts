import mongoose, { Schema, type Document } from 'mongoose';

export interface FollowDoc extends Document {
  followerId: string;
  targetId: string;
  createdAt: Date;
}

const followSchema = new Schema<FollowDoc>(
  {
    followerId: { type: String, required: true },
    targetId: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'follows' }
);

followSchema.index({ followerId: 1, targetId: 1 }, { unique: true });
followSchema.index({ targetId: 1 });

export const FollowModel = mongoose.model<FollowDoc>('Follow', followSchema);
