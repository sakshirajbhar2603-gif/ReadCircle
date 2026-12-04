import { Router } from 'express';
import { getDatabaseHealth } from '../config/database.ts';
import { authRouter } from './authRoutes.ts';
import { booksRouter } from './bookRoutes.ts';
import { libraryRouter } from './libraryRoutes.ts';
import { adminRouter, moderationRouter, reportsRouter } from './moderationRoutes.ts';
import { reviewsRouter } from './reviewRoutes.ts';
import { accountRouter, profileRouter, usersRouter } from './userRoutes.ts';

const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  const database = getDatabaseHealth();
  const statusCode = database === 'connected' ? 200 : 503;
  res.status(statusCode).json({
    status: database === 'connected' ? 'ok' : 'degraded',
    service: 'readcircle-api',
    database,
  });
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/books', booksRouter);
apiRouter.use('/library', libraryRouter);
apiRouter.use('/reviews', reviewsRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/profile', profileRouter);
apiRouter.use('/account', accountRouter);
apiRouter.use('/reports', reportsRouter);
apiRouter.use('/moderation', moderationRouter);
apiRouter.use('/admin', adminRouter);

export { apiRouter };
