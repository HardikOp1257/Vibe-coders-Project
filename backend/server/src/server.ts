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
    app.listen(env.PORT, () => {
      console.log(`CarbonTrack API running on port ${env.PORT}`);
    });
  } catch (error) {
    // Log startup failures clearly before exiting
    console.error('Failed to start CarbonTrack server:', error);
    process.exit(1);
  }
}

bootstrap();
