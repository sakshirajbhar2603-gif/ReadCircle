import type { Response } from 'express';
import type { AuthedRequest } from '../middlewares/auth.ts';
import { authService, toSessionUser } from '../services/authService.ts';

export const authController = {
  async me(req: AuthedRequest, res: Response): Promise<void> {
    if (!req.currentUser || !req.session) {
      res.json({ user: null });
      return;
    }
    res.json({ user: toSessionUser(req.currentUser, req.session.modUnlocked) });
  },

  async demo(_req: AuthedRequest, res: Response): Promise<void> {
    const result = await authService.loginDemo();
    res.json(result);
  },

  async register(req: AuthedRequest, res: Response): Promise<void> {
    const result = await authService.register(req.body);
    res.status(201).json(result);
  },

  async verifyEmail(req: AuthedRequest, res: Response): Promise<void> {
    const result = await authService.verifyEmail(
      req.currentUser!.id,
      req.body.code,
      req.session?.modUnlocked
    );
    res.json(result);
  },

  async resendVerification(req: AuthedRequest, res: Response): Promise<void> {
    const result = await authService.resendVerification(req.currentUser!.id);
    res.json(result);
  },

  async login(req: AuthedRequest, res: Response): Promise<void> {
    const result = await authService.login(req.body);
    res.json(result);
  },

  async forgotPassword(req: AuthedRequest, res: Response): Promise<void> {
    const result = await authService.forgotPassword(req.body.email);
    res.json(result);
  },

  async resetPassword(req: AuthedRequest, res: Response): Promise<void> {
    const result = await authService.resetPassword(req.body);
    res.json(result);
  },

  async logout(req: AuthedRequest, res: Response): Promise<void> {
    const result = await authService.logout(req.session);
    res.json(result);
  },
};
