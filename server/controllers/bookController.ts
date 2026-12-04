import type { Response } from 'express';
import type { AuthedRequest } from '../middlewares/auth.ts';
import { bookService } from '../services/bookService.ts';

export const bookController = {
  async list(req: AuthedRequest, res: Response): Promise<void> {
    const result = await bookService.listBooks(
      req.query as unknown as {
        q: string;
        genre: string;
        sort: string;
        page: number;
        limit: number;
      },
      req.currentUser?.id
    );
    res.json(result);
  },

  async detail(req: AuthedRequest, res: Response): Promise<void> {
    const result = await bookService.getBookDetail(String(req.params.id), req.currentUser?.id);
    res.json(result);
  },
};
