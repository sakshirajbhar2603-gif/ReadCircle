import mongoose, { Schema, type Document } from 'mongoose';

export interface ReportDoc extends Document {
  id: string;
  code: string;
  targetType: 'review' | 'comment' | 'user';
  targetId: string;
  targetSummary: string;
  targetAuthorId?: string;
  targetAuthorName?: string;
  excerpt: string;
  category: string;
  reporterCount: number;
  reporterIds: string[];
  suggestedReason: string;
  status: 'pending' | 'dismissed' | 'removed' | 'suspended';
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new Schema<ReportDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    code: { type: String, required: true, unique: true },
    targetType: { type: String, enum: ['review', 'comment', 'user'], required: true },
    targetId: { type: String, required: true },
    targetSummary: { type: String, required: true, maxlength: 140 },
    targetAuthorId: { type: String, required: false },
    targetAuthorName: { type: String, required: false },
    excerpt: { type: String, required: true, maxlength: 300 },
    category: { type: String, required: true },
    reporterCount: { type: Number, default: 1, min: 1 },
    reporterIds: { type: [String], default: [] },
    suggestedReason: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'dismissed', 'removed', 'suspended'],
      default: 'pending',
    },
  },
  { timestamps: true, collection: 'reports' }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ targetId: 1, status: 1 });

export const ReportModel = mongoose.model<ReportDoc>('Report', reportSchema);
