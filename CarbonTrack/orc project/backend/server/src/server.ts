// Load environment variables first — must happen before any other import uses them
import './config/env';

import { env } from './config/env';
import { connectDatabase } from './config/database';
import app from './app';

/**
 * Bootstrap function:
 * 1. Connect to MongoDB
 * 2. Start the Express HTTP server
 */
async function bootstrap(): Promise<void> {
  try {
    // Step 1: Establish database connection
    await connectDatabase();

    // Step 2: Start listening for HTTP requests
    const server = app.listen(env.PORT, env.HOST, () => {
      console.log(`CarbonTrack API running on ${env.HOST}:${env.PORT}`);
    });

    // Step 3: Graceful shutdown on SIGTERM
    process.on('SIGTERM', () => {
      console.log('SIGTERM received. Shutting down gracefully...');
      server.close(() => {
        console.log('Server closed');
        process.exit(0);
      });
      // Force exit after 30 seconds
      setTimeout(() => {
        console.error('Forced shutdown after 30 second timeout');
        process.exit(1);
      }, 30000);
    });

    process.on('SIGINT', () => {
      console.log('SIGINT received. Shutting down gracefully...');
      server.close(() => {
        console.log('Server closed');
        process.exit(0);
      });
    });
  } catch (error) {
    // Log startup failures clearly before exiting
    console.error('Failed to start CarbonTrack server:', error);
    process.exit(1);
  }
}

bootstrap();
