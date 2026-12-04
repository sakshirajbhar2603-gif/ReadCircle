import mongoose, { Schema, type Document } from 'mongoose';
import type { BookGenreSlug } from '../../src/types/readcircle.ts';

export interface BookDoc extends Document {
  id: string;
  title: string;
  author: string;
  genreSlug: BookGenreSlug;
  genreLabel: string;
  totalPages: number;
  publishedYear: number;
  description: string;
  coverUrl?: string;
  baseRating: number;
  baseRatingCount: number;
  sourceAttribution: string;
  createdAt: Date;
  updatedAt: Date;
}

const bookSchema = new Schema<BookDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    author: { type: String, required: true, trim: true },
    genreSlug: { type: String, enum: ['fiction', 'nonfiction', 'mythology'], required: true },
    genreLabel: { type: String, required: true },
    totalPages: { type: Number, required: true, min: 1 },
    publishedYear: { type: Number, required: true },
    description: { type: String, required: true },
    coverUrl: { type: String, required: false },
    baseRating: { type: Number, required: true, min: 0, max: 5 },
    baseRatingCount: { type: Number, required: true, min: 0 },
    sourceAttribution: { type: String, default: 'curated-seed' },
  },
  { timestamps: true, collection: 'books' }
);

bookSchema.index({ genreSlug: 1 });
bookSchema.index({ title: 1, author: 1 });

export const BookModel = mongoose.model<BookDoc>('Book', bookSchema);
