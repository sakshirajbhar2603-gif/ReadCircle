import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { getEnv } from './config/env.ts';
import { errorHandler, notFoundApiHandler } from './middlewares/errorHandler.ts';
import { requestContextMiddleware } from './middlewares/requestContext.ts';
import { apiRouter } from './routes/index.ts';

export function createApiApp(): Express {
  const app = express();
  const env = getEnv();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  const allowedOrigins = new Set<string>();
  if (env.appUrl) {
    allowedOrigins.add(env.appUrl);
  }
  if (env.nodeEnv !== 'production') {
    allowedOrigins.add(`http://localhost:${env.port}`);
    allowedOrigins.add(`http://127.0.0.1:${env.port}`);
  }

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin) || env.nodeEnv !== 'production') {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(requestContextMiddleware);
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', apiRouter);
  app.use('/api/*', notFoundApiHandler);

  app.use(errorHandler);

  return app;
}
