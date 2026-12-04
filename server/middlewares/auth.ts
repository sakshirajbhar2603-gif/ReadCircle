import type { NextFunction, Response } from 'express';
import type { UserDoc } from '../models/index.ts';
import { userRepository } from '../repositories/userRepository.ts';
import {
  extractBearerToken,
  verifySessionToken,
  type SessionTokenPayload,
} from '../utils/crypto.ts';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.ts';
import type { RequestWithContext } from './requestContext.ts';

export interface AuthedRequest extends RequestWithContext {
  session?: SessionTokenPayload;
  currentUser?: UserDoc;
}

async function resolveAuth(req: AuthedRequest): Promise<void> {
  const token = extractBearerToken(req);
  if (!token) return;

  const payload = verifySessionToken(token);
  if (!payload) return;

  const revoked = await userRepository.isTokenRevoked(payload.jti);
  if (revoked) return;

  const user = await userRepository.findById(payload.uid);
  if (!user || user.status === 'deleted' || user.status === 'suspended') {
    return;
  }

  req.session = payload;
  req.currentUser = user;
}

export function attachOptionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  resolveAuth(req)
    .then(() => next())
    .catch(next);
}

export function requireAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  resolveAuth(req)
    .then(() => {
      if (!req.currentUser || !req.session) {
        next(new UnauthorizedError('Authentication required. Please sign in.'));
        return;
      }
      next();
    })
    .catch(next);
}

export function requireVerifiedEmail(
  actionMessage = 'Please verify your email address before performing this action.'
) {
  return (req: AuthedRequest, _res: Response, next: NextFunction): void => {
    if (!req.currentUser) {
      next(new UnauthorizedError('Authentication required. Please sign in.'));
      return;
    }
    if (!req.currentUser.emailVerified) {
      next(new ForbiddenError(actionMessage));
      return;
    }
    next();
  };
}

export function requireModerator(req: AuthedRequest, _res: Response, next: NextFunction): void {
  resolveAuth(req)
    .then(() => {
      if (!req.currentUser || !req.session) {
        next(new UnauthorizedError('Authentication required. Please sign in.'));
        return;
      }
      const isPrivileged =
        req.currentUser.role === 'moderator' ||
        req.currentUser.role === 'admin' ||
        Boolean(req.session.modUnlocked);
      if (!isPrivileged) {
        next(new ForbiddenError('Moderator or administrator access is required.'));
        return;
      }
      next();
    })
    .catch(next);
}
