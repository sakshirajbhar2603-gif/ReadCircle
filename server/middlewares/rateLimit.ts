import type { NextFunction, Request, Response } from 'express';
import { TooManyRequestsError } from '../utils/errors.ts';

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

export function createRateLimiter(bucketName: string, maxRequests: number, windowMs: number) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (process.env.NODE_ENV === 'test' && process.env.ENABLE_TEST_RATE_LIMIT !== 'true') {
      next();
      return;
    }

    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${bucketName}:${ip}`;
    const now = Date.now();
    const existing = rateBuckets.get(key);

    if (!existing || existing.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      // Prune stale buckets occasionally to prevent unbounded memory growth
      if (rateBuckets.size > 5000) {
        for (const [bucketKey, bucket] of rateBuckets.entries()) {
          if (bucket.resetAt <= now) {
            rateBuckets.delete(bucketKey);
          }
        }
      }
      next();
      return;
    }

    if (existing.count >= maxRequests) {
      next(new TooManyRequestsError());
      return;
    }

    existing.count += 1;
    next();
  };
}

export function clearRateLimitBuckets(): void {
  rateBuckets.clear();
}
