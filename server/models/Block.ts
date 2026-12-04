import mongoose, { Schema, type Document } from 'mongoose';

export interface BlockDoc extends Document {
  blockerId: string;
  targetId: string;
  createdAt: Date;
}

const blockSchema = new Schema<BlockDoc>(
  {
    blockerId: { type: String, required: true },
    targetId: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'blocks' }
);

blockSchema.index({ blockerId: 1, targetId: 1 }, { unique: true });
blockSchema.index({ targetId: 1 });

export const BlockModel = mongoose.model<BlockDoc>('Block', blockSchema);
