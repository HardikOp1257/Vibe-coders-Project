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
    const guidance: Record<string, string> = {
      'MONGO_URI': 'MongoDB connection URL (e.g., mongodb://localhost:27017/carbontrack)',
      'JWT_SECRET': 'Secret key for JWT signing (use a strong random string in production)',
    };
    const hint = guidance[key] || 'Check .env.example for reference';
    throw new Error(`Missing required environment variable: ${key}\nGuidance: ${hint}\nFix: Add to .env file or set as environment variable`);
  }
  return value;
}

function parseIntEnv(key: string, defaultValue: number): number {
  const raw = process.env[key];
  if (!raw) return defaultValue;
  const parsed = parseInt(raw, 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`Invalid integer for environment variable: ${key}`);
  }
  return parsed;
}

function parseCsvEnv(key: string, defaultValue: string[]): string[] {
  const raw = process.env[key];
  if (!raw) return defaultValue;
  return raw.split(',').map((v) => v.trim()).filter(Boolean);
}

// Exported environment configuration — all env access goes through here
export const env = {
  PORT: parseIntEnv('PORT', 5000),
  HOST: process.env['HOST'] ?? '0.0.0.0',
  MONGO_URI: requireEnv('MONGO_URI'),
  NODE_ENV: process.env['NODE_ENV'] ?? 'development',
  JWT_SECRET: requireEnv('JWT_SECRET'),
  JWT_EXPIRES_IN: (process.env['JWT_EXPIRES_IN'] ?? '7d') as string,

  // Day 4: OCR & Upload configuration
  OCR_SERVICE_URL: process.env['OCR_SERVICE_URL'] ?? 'http://localhost:8000',
  OCR_TIMEOUT_MS: parseIntEnv('OCR_TIMEOUT_MS', 30000),
  UPLOAD_MAX_FILE_SIZE: parseIntEnv('UPLOAD_MAX_FILE_SIZE', 5 * 1024 * 1024),
  UPLOAD_ALLOWED_MIME_TYPES: parseCsvEnv('UPLOAD_ALLOWED_MIME_TYPES', [
    'image/jpeg',
    'image/jpg',
    'image/png',
  ]),
  FRONTEND_URL: process.env['FRONTEND_URL'] ?? 'http://localhost:3000',
  SERVE_FRONTEND: process.env['SERVE_FRONTEND'] === 'true',
  FRONTEND_DIST_PATH: process.env['FRONTEND_DIST_PATH'] ?? '',
};

// Validate critical configuration at startup
if (env.NODE_ENV === 'production') {
  if (env.JWT_SECRET === 'change_this_secret_in_production') {
    throw new Error('FATAL: JWT_SECRET not changed for production. Set a strong secret in .env');
  }
  if (env.OCR_SERVICE_URL === 'http://localhost:8000') {
    throw new Error('FATAL: OCR_SERVICE_URL points to localhost in production. Update in .env');
  }
}

