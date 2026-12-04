import type { Response } from 'express';
import type { AuthedRequest } from '../middlewares/auth.ts';
import { reviewService } from '../services/reviewService.ts';

export const reviewController = {
  async community(req: AuthedRequest, res: Response): Promise<void> {
    const result = await reviewService.listCommunityReviews(req.currentUser?.id);
    res.json(result);
  },

  async publish(req: AuthedRequest, res: Response): Promise<void> {
    const result = await reviewService.publishReview(
      req.currentUser!,
      String(req.params.bookId),
      req.body
    );
    res.status(201).json(result);
  },

  async remove(req: AuthedRequest, res: Response): Promise<void> {
    const result = await reviewService.deleteReview(
      String(req.params.reviewId),
      req.currentUser!,
      req.session?.modUnlocked
    );
    res.json(result);
  },

  async toggleHelpful(req: AuthedRequest, res: Response): Promise<void> {
    const result = await reviewService.toggleHelpful(
      String(req.params.reviewId),
      req.currentUser!.id
    );
    res.json(result);
  },
};
