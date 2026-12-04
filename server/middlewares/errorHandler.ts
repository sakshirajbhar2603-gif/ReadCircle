import type { NextFunction, Response } from 'express';
import { ERROR_CODES } from '../constants/index.ts';
import { logger } from '../config/logger.ts';
import { getEnv } from '../config/env.ts';
import { AppError } from '../utils/errors.ts';
import type { RequestWithContext } from './requestContext.ts';

export function notFoundApiHandler(req: RequestWithContext, res: Response): void {
  res.status(404).json({
    success: false,
    error: `Endpoint not found: ${req.method} ${req.path}`,
    message: `Endpoint not found: ${req.method} ${req.path}`,
    code: ERROR_CODES.NOT_FOUND,
    requestId: req.requestId,
  });
}

export function errorHandler(
  err: unknown,
  req: RequestWithContext,
  res: Response,
  _next: NextFunction
): void {
  const requestId = req.requestId;

  if (err instanceof AppError) {
    if (!err.isOperational || err.statusCode >= 500) {
      logger.error('Operational server error', {
        requestId,
        code: err.code,
        statusCode: err.statusCode,
        message: err.message,
      });
    }
    res.status(err.statusCode).json({
      success: false,
      error: err.message,
      message: err.message,
      code: err.code,
      ...(err.errors ? { errors: err.errors } : {}),
      requestId,
    });
    return;
  }

  // Handle MongoDB duplicate key errors cleanly
  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    res.status(409).json({
      success: false,
      error: 'A conflicting record already exists.',
      message: 'A conflicting record already exists.',
      code: ERROR_CODES.CONFLICT,
      requestId,
    });
    return;
  }

  // Handle malformed JSON body from express.json()
  if (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    (err as { type?: string }).type === 'entity.parse.failed'
  ) {
    res.status(400).json({
      success: false,
      error: 'Invalid JSON request body.',
      message: 'Invalid JSON request body.',
      code: ERROR_CODES.VALIDATION_ERROR,
      requestId,
    });
    return;
  }

  const isProd = getEnv().nodeEnv === 'production';
  const rawMessage = err instanceof Error ? err.message : 'Unexpected server error';

  logger.error('Unhandled API error', {
    requestId,
    path: req.path,
    method: req.method,
    message: rawMessage,
    ...(isProd ? {} : { stack: err instanceof Error ? err.stack : undefined }),
  });

  res.status(500).json({
    success: false,
    error: 'An unexpected internal error occurred. Please try again.',
    message: 'An unexpected internal error occurred. Please try again.',
    code: ERROR_CODES.INTERNAL_ERROR,
    requestId,
  });
}
