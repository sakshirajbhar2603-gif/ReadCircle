import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const DEV_EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

export interface EnvConfig {
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  mongodbUri: string;
  sessionSecret: string;
  appUrl: string;
  moderatorPasscode: string;
  exposeDevEmailHints: boolean;
}

export function getEnv(): EnvConfig {
  const rawEnv = process.env.NODE_ENV;
  const nodeEnv: EnvConfig['nodeEnv'] =
    rawEnv === 'production' || rawEnv === 'test' ? rawEnv : 'development';

  const port = Number(process.env.PORT) || 3000;
  const mongodbUri =
    (process.env.MONGODB_URI || '').trim() || 'mongodb://127.0.0.1:27017/readcircle';

  const configuredSecret = (process.env.SESSION_SECRET || '').trim();
  if (nodeEnv === 'production' && configuredSecret.length < 32) {
    throw new Error('SESSION_SECRET must be set to at least 32 characters in production.');
  }
  const sessionSecret = configuredSecret || DEV_EPHEMERAL_SECRET;

  const appUrl = (process.env.APP_URL || '').trim();
  const moderatorPasscode = (process.env.MODERATOR_PASSCODE || '').trim();
  const exposeDevEmailHints =
    nodeEnv !== 'production' &&
    (process.env.EXPOSE_DEV_EMAIL_HINTS === undefined ||
      process.env.EXPOSE_DEV_EMAIL_HINTS === 'true');

  return {
    nodeEnv,
    port,
    mongodbUri,
    sessionSecret,
    appUrl,
    moderatorPasscode,
    exposeDevEmailHints,
  };
}
