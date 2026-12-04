import type { Response } from 'express';
import type { AuthedRequest } from '../middlewares/auth.ts';
import { userService } from '../services/userService.ts';

export const userController = {
  async listCircle(req: AuthedRequest, res: Response): Promise<void> {
    const readers = await userService.listCircleReaders(req.currentUser?.id);
    res.json({ readers });
  },

  async getProfile(req: AuthedRequest, res: Response): Promise<void> {
    const payload = await userService.getPublicProfile(
      String(req.params.userId),
      req.currentUser?.id
    );
    res.json(payload);
  },

  async toggleFollow(req: AuthedRequest, res: Response): Promise<void> {
    const result = await userService.toggleFollow(req.currentUser!.id, String(req.params.userId));
    res.json(result);
  },

  async toggleBlock(req: AuthedRequest, res: Response): Promise<void> {
    const result = await userService.toggleBlock(req.currentUser!.id, String(req.params.userId));
    res.json(result);
  },

  async updateProfile(req: AuthedRequest, res: Response): Promise<void> {
    const result = await userService.updateProfile(
      req.currentUser!.id,
      req.body,
      req.session?.modUnlocked
    );
    res.json(result);
  },

  async updatePreferences(req: AuthedRequest, res: Response): Promise<void> {
    const result = await userService.updatePreferences(
      req.currentUser!.id,
      req.body,
      req.session?.modUnlocked
    );
    res.json(result);
  },

  async deleteAccount(req: AuthedRequest, res: Response): Promise<void> {
    const result = await userService.deleteAccount(
      req.currentUser!.id,
      req.body,
      req.session,
      req.requestId
    );
    res.json(result);
  },
};
