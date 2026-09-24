import mongoose from 'mongoose';
import { env } from './env';

let memoryServerInstance: any = null;

/**
 * Connects to MongoDB using Mongoose.
 * Attempts to connect to MONGO_URI first. If unavailable, falls back to
 * an in-memory MongoDB instance for seamless local execution.
 */
export async function connectDatabase(): Promise<void> {
  try {
    await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 2500,
    });
    console.log(`✅ MongoDB connected successfully to ${env.MONGO_URI}`);
  } catch (error) {
    console.warn(`⚠️ Could not connect to MongoDB at ${env.MONGO_URI}.`);
    console.log('🔄 Initializing embedded MongoDB Memory Server for local development...');
    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      memoryServerInstance = await MongoMemoryServer.create({
        instance: {
          dbName: 'carbontrack',
        },
      });
      const memoryUri = memoryServerInstance.getUri();
      await mongoose.connect(memoryUri);
      console.log(`✅ Embedded MongoDB Memory Server connected successfully at: ${memoryUri}`);
    } catch (memError) {
      console.error('❌ Failed to start embedded MongoDB:', memError);
      throw error;
    }
  }
}

export async function disconnectDatabase(): Promise<void> {
  try {
    await mongoose.disconnect();
    if (memoryServerInstance) {
      await memoryServerInstance.stop();
      memoryServerInstance = null;
    }
  } catch (err) {
    console.error('Error disconnecting database:', err);
  }
}
