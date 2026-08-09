import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

/**
 * Reads and validates a required environment variable.
 * Throws a descriptive error at startup if the variable is missing.
 */
function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

// Exported environment configuration — all env access goes through here
export const env = {
  PORT: parseInt(process.env['PORT'] ?? '5000', 10),
  MONGO_URI: requireEnv('MONGO_URI'),
  NODE_ENV: process.env['NODE_ENV'] ?? 'development',
  JWT_SECRET: requireEnv('JWT_SECRET'),
  JWT_EXPIRES_IN: (process.env['JWT_EXPIRES_IN'] ?? '7d') as string,
};
