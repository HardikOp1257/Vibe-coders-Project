import mongoose from 'mongoose';
import { env } from './env';

/**
 * Connects to MongoDB using Mongoose.
 * Reads MONGO_URI from environment config — never hard-coded.
 * Logs success or failure clearly and re-throws on failure so server.ts can handle it.
 */
export async function connectDatabase(): Promise<void> {
  try {
    await mongoose.connect(env.MONGO_URI);
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection failed:', error);
    // Re-throw so the caller (server.ts) can decide whether to exit
    throw error;
  }
}
