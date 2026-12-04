import { SYSTEM_CONFIG_KEY } from '../constants/index.ts';
import { logger } from '../config/logger.ts';
import {
  AuditEventModel,
  BookModel,
  FollowModel,
  LibraryEntryModel,
  ReportModel,
  ReviewModel,
  SystemConfigModel,
  UserModel,
} from '../models/index.ts';
import {
  SEED_AUDIT_EVENTS,
  SEED_BOOKS,
  SEED_FOLLOWS,
  SEED_LIBRARY_ENTRIES,
  SEED_REPORTS,
  SEED_REVIEWS,
  SEED_USERS,
} from './seedData.ts';

export async function ensureSeedDatabase(): Promise<void> {
  const existingBooksCount = await BookModel.countDocuments();
  const existingUsersCount = await UserModel.countDocuments();

  const seededBooks = await BookModel.bulkWrite(
    SEED_BOOKS.map((book) => {
      const { coverUrl, ...bookFields } = book;
      return {
        updateOne: {
          filter: { id: book.id },
          update: {
            $setOnInsert: bookFields,
            ...(coverUrl ? { $set: { coverUrl } } : {}),
          },
          upsert: true,
        },
      };
    })
  );

  if (existingUsersCount === 0) {
    await UserModel.insertMany(SEED_USERS);
    await LibraryEntryModel.insertMany(SEED_LIBRARY_ENTRIES);
    await ReviewModel.insertMany(SEED_REVIEWS);
    await FollowModel.insertMany(SEED_FOLLOWS);
    await ReportModel.insertMany(SEED_REPORTS);
    await AuditEventModel.insertMany(SEED_AUDIT_EVENTS);
  }

  await SystemConfigModel.updateOne(
    { key: SYSTEM_CONFIG_KEY },
    {
      $setOnInsert: {
        key: SYSTEM_CONFIG_KEY,
        moderatorPasscodeHash: null,
        nextReportNumber: 410,
      },
    },
    { upsert: true }
  );

  if (seededBooks.upsertedCount > 0 || existingBooksCount === 0 || existingUsersCount === 0) {
    logger.info('Initialized ReadCircle seed data in MongoDB');
  }
}
