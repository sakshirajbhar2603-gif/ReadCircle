import { getEnv } from '../config/env.ts';
import { logger } from '../config/logger.ts';

export const emailService = {
  async sendVerificationCode(email: string, code: string): Promise<string | undefined> {
    const { exposeDevEmailHints } = getEnv();
    logger.info('Queued email verification message', { recipientDomain: email.split('@')[1] || '' });
    return exposeDevEmailHints ? code : undefined;
  },

  async sendPasswordResetCode(email: string, code: string): Promise<string | undefined> {
    const { exposeDevEmailHints } = getEnv();
    logger.info('Queued password reset message', { recipientDomain: email.split('@')[1] || '' });
    return exposeDevEmailHints ? code : undefined;
  },
};
