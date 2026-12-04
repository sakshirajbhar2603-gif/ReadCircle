import mongoose, { Schema, type Document } from 'mongoose';
import type { ReadingStatus } from '../../src/types/readcircle.ts';

export interface LibraryEntryDoc extends Document {
  id: string;
  userId: string;
  bookId: string;
  status: ReadingStatus;
  currentPage: number;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const libraryEntrySchema = new Schema<LibraryEntryDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true },
    bookId: { type: String, required: true },
    status: { type: String, enum: ['reading', 'want', 'read'], required: true },
    currentPage: { type: Number, required: true, min: 0, default: 0 },
    completedAt: { type: Date, required: false },
  },
  { timestamps: true, collection: 'library_entries' }
);

libraryEntrySchema.index({ userId: 1, bookId: 1 }, { unique: true });
libraryEntrySchema.index({ userId: 1, updatedAt: -1 });

export const LibraryEntryModel = mongoose.model<LibraryEntryDoc>(
  'LibraryEntry',
  libraryEntrySchema
);
