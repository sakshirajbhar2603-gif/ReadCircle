import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createApiApp } from './server/app.ts';
import { connectDatabase, disconnectDatabase } from './server/config/database.ts';
import { getEnv } from './server/config/env.ts';
import { logger } from './server/config/logger.ts';
import { errorHandler } from './server/middlewares/errorHandler.ts';
import { ensureSeedDatabase } from './server/seed/seedDatabase.ts';

async function startServer() {
  const env = getEnv();
  await connectDatabase(env.mongodbUri);
  await ensureSeedDatabase();

  const app = createApiApp();

  if (env.nodeEnv !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.use(errorHandler);

  const server = app.listen(env.port, '0.0.0.0', () => {
    logger.info('ReadCircle server listening', {
      url: `http://0.0.0.0:${env.port}`,
      env: env.nodeEnv,
    });
    console.log(`ReadCircle server listening on http://0.0.0.0:${env.port}`);
  });

  const shutdown = async (signal: string) => {
    logger.info('Shutdown signal received', { signal });
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

startServer().catch((err) => {
  logger.error('Failed to start ReadCircle server', {
    message: err instanceof Error ? err.message : String(err),
  });
  console.error('Failed to start ReadCircle server:', err);
  process.exit(1);
});
