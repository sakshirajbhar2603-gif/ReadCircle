import { BlockModel, FollowModel } from '../models/index.ts';

export const socialRepository = {
  async isBlockedPair(userA: string, userB: string): Promise<boolean> {
    const found = await BlockModel.exists({
      $or: [
        { blockerId: userA, targetId: userB },
        { blockerId: userB, targetId: userA },
      ],
    });
    return Boolean(found);
  },

  async isBlockedBy(blockerId: string, targetId: string): Promise<boolean> {
    const found = await BlockModel.exists({ blockerId, targetId });
    return Boolean(found);
  },

  async getBlockedTargetIds(blockerId: string): Promise<string[]> {
    const rows = await BlockModel.find({ blockerId }).select('targetId -_id').lean();
    return rows.map((r) => r.targetId);
  },

  async toggleBlock(blockerId: string, targetId: string): Promise<boolean> {
    const existing = await BlockModel.findOne({ blockerId, targetId });
    if (existing) {
      await BlockModel.deleteOne({ _id: existing._id });
      return false;
    }
    await BlockModel.create({ blockerId, targetId });
    await FollowModel.deleteMany({
      $or: [
        { followerId: blockerId, targetId },
        { followerId: targetId, targetId: blockerId },
      ],
    });
    return true;
  },

  async toggleFollow(followerId: string, targetId: string): Promise<boolean> {
    const existing = await FollowModel.findOne({ followerId, targetId });
    if (existing) {
      await FollowModel.deleteOne({ _id: existing._id });
      return false;
    }
    await FollowModel.create({ followerId, targetId });
    return true;
  },

  async getFollowerIds(userId: string): Promise<string[]> {
    const rows = await FollowModel.find({ targetId: userId }).select('followerId -_id').lean();
    return rows.map((r) => r.followerId);
  },

  async getFollowingIds(userId: string): Promise<string[]> {
    const rows = await FollowModel.find({ followerId: userId }).select('targetId -_id').lean();
    return rows.map((r) => r.targetId);
  },

  async deleteAllFollowsForUser(userId: string): Promise<void> {
    await FollowModel.deleteMany({
      $or: [{ followerId: userId }, { targetId: userId }],
    });
  },
};
