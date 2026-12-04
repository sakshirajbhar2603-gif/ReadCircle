import { RevokedTokenModel, UserModel, type UserDoc } from '../models/index.ts';
import type { AccountStatus, UserPreferences, UserRole } from '../../src/types/readcircle.ts';

export interface CreateUserInput {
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
  preferences: UserPreferences;
  isDemo: boolean;
}

export const userRepository = {
  async findById(id: string): Promise<UserDoc | null> {
    return UserModel.findOne({ id });
  },

  async findActiveOrPendingById(id: string): Promise<UserDoc | null> {
    return UserModel.findOne({ id, status: { $ne: 'deleted' } });
  },

  async findByEmailNonDeleted(email: string): Promise<UserDoc | null> {
    return UserModel.findOne({ email: email.toLowerCase(), status: { $ne: 'deleted' } });
  },

  async findByIds(ids: string[]): Promise<UserDoc[]> {
    if (ids.length === 0) return [];
    return UserModel.find({ id: { $in: ids }, status: 'active' });
  },

  async listCircleReaders(excludeUserId?: string): Promise<UserDoc[]> {
    const query: Record<string, unknown> = { status: 'active', role: 'reader' };
    if (excludeUserId) {
      query.id = { $ne: excludeUserId };
    }
    return UserModel.find(query).sort({ createdAt: 1 });
  },

  async listSuspendedUsers(): Promise<UserDoc[]> {
    return UserModel.find({ status: 'suspended' }).sort({ updatedAt: -1 });
  },

  async create(input: CreateUserInput): Promise<UserDoc> {
    return UserModel.create(input);
  },

  async save(user: UserDoc): Promise<UserDoc> {
    return user.save();
  },

  async isTokenRevoked(jti: string): Promise<boolean> {
    const found = await RevokedTokenModel.exists({ jti });
    return Boolean(found);
  },

  async revokeToken(jti: string, expiresAt: Date): Promise<void> {
    await RevokedTokenModel.updateOne(
      { jti },
      { $setOnInsert: { jti, expiresAt } },
      { upsert: true }
    );
  },
};
