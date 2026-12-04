import mongoose, { Schema, type Document } from 'mongoose';

export interface ReviewDoc extends Document {
  id: string;
  bookId: string;
  userId: string;
  authorName: string;
  rating: number;
  body: string;
  hasSpoiler: boolean;
  spoilerNote?: string;
  status: 'published' | 'removed';
  helpfulCount: number;
  likedUserIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<ReviewDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    bookId: { type: String, required: true },
    userId: { type: String, required: true },
    authorName: { type: String, required: true, maxlength: 80 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    body: { type: String, required: true, minlength: 3, maxlength: 2000 },
    hasSpoiler: { type: Boolean, default: false },
    spoilerNote: { type: String, required: false, maxlength: 120 },
    status: { type: String, enum: ['published', 'removed'], default: 'published' },
    helpfulCount: { type: Number, default: 0, min: 0 },
    likedUserIds: { type: [String], default: [] },
  },
  { timestamps: true, collection: 'reviews' }
);

reviewSchema.index({ bookId: 1, status: 1, createdAt: -1 });
reviewSchema.index({ userId: 1, bookId: 1, status: 1 });
reviewSchema.index({ status: 1, createdAt: -1 });

export const ReviewModel = mongoose.model<ReviewDoc>('Review', reviewSchema);
