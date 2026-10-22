import mongoose from 'mongoose';
import { env } from './env';

let memoryServerInstance: any = null;
let usedMemoryFallback = false;

export interface DatabaseStatus {
  connected: boolean;
  persistent: boolean;
  mode: 'configured' | 'memory' | 'disconnected';
  name: string | null;
}

/**
 * Reports current database connection status without exposing connection
 * strings or credentials.
 */
export function getDatabaseStatus(): DatabaseStatus {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const state = states[mongoose.connection.readyState] || 'unknown';
  const connected = state === 'connected';
  return {
    connected,
    persistent: connected && !usedMemoryFallback,
    mode: connected ? (usedMemoryFallback ? 'memory' : 'configured') : 'disconnected',
    name: connected ? mongoose.connection.name ?? null : null,
  };
}

/**
 * Connects to MongoDB using Mongoose.
 * Attempts to connect to MONGO_URI first. If unavailable, falls back to
 * an in-memory MongoDB instance for local development.
 */
export async function connectDatabase(): Promise<void> {
  try {
    await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 2500,
    });
    usedMemoryFallback = false;
    console.log(`✅ MongoDB connected successfully (database: ${mongoose.connection.name})`);
  } catch (error) {
    if (env.NODE_ENV === 'production') {
      console.error(`❌ Production database connection to ${env.MONGO_URI} failed. In-memory fallback is disabled in production.`);
      throw error;
    }
    console.warn('⚠️ Could not connect to the configured MongoDB URI.');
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
      usedMemoryFallback = true;
      console.log(`✅ Embedded MongoDB Memory Server connected successfully (development fallback, data is not persisted across restarts)`);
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
