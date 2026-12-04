import type { Response } from 'express';
import type { AuthedRequest } from '../middlewares/auth.ts';
import { moderationService } from '../services/moderationService.ts';

export const moderationController = {
  async submitReport(req: AuthedRequest, res: Response): Promise<void> {
    const result = await moderationService.submitReport(req.currentUser!, req.body);
    res.status(201).json(result);
  },

  async accessStatus(req: AuthedRequest, res: Response): Promise<void> {
    const result = await moderationService.getAccessStatus(
      req.currentUser,
      req.session?.modUnlocked
    );
    res.json(result);
  },

  async claimAccess(req: AuthedRequest, res: Response): Promise<void> {
    const result = await moderationService.claimAccess(
      req.body.passcode,
      req.currentUser,
      req.requestId
    );
    res.json(result);
  },

  async unlockAccess(req: AuthedRequest, res: Response): Promise<void> {
    const result = await moderationService.unlockAccess(req.body.passcode, req.currentUser);
    res.json(result);
  },

  async queue(_req: AuthedRequest, res: Response): Promise<void> {
    const result = await moderationService.getQueue();
    res.json(result);
  },

  async resolve(req: AuthedRequest, res: Response): Promise<void> {
    const result = await moderationService.resolveReport(
      String(req.params.reportId),
      req.body,
      req.currentUser!,
      req.requestId
    );
    res.json(result);
  },

  async restoreUser(req: AuthedRequest, res: Response): Promise<void> {
    const result = await moderationService.restoreUser(
      String(req.params.userId),
      req.body.reason,
      req.currentUser!,
      req.requestId
    );
    res.json(result);
  },
};
