import type { Response } from 'express';
import type { AuthedRequest } from '../middlewares/auth.ts';
import { libraryService } from '../services/libraryService.ts';

export const libraryController = {
  async list(req: AuthedRequest, res: Response): Promise<void> {
    const result = await libraryService.getUserLibrary(req.currentUser!.id);
    res.json(result);
  },

  async upsert(req: AuthedRequest, res: Response): Promise<void> {
    const result = await libraryService.upsertEntry(
      req.currentUser!.id,
      String(req.params.bookId),
      req.body
    );
    res.json(result);
  },

  async remove(req: AuthedRequest, res: Response): Promise<void> {
    const result = await libraryService.removeEntry(req.currentUser!.id, String(req.params.bookId));
    res.json(result);
  },
};
