import mongoose from 'mongoose';
import { getEnv } from './env.ts';
import { logger } from './logger.ts';

let isConnected = false;

export async function connectDatabase(uri?: string): Promise<typeof mongoose> {
  const targetUri = uri || getEnv().mongodbUri;
  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    return mongoose;
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(targetUri, {
    serverSelectionTimeoutMS: 5000,
  });
  isConnected = true;
  logger.info('Connected to MongoDB', { dbName: mongoose.connection.name });
  return mongoose;
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
    logger.info('Disconnected from MongoDB');
  }
}

export function getDatabaseHealth(): 'connected' | 'disconnected' {
  return mongoose.connection.readyState === 1 || isConnected ? 'connected' : 'disconnected';
}
