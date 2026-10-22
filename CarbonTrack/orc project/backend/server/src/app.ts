import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import { env } from './config/env';
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import receiptRoutes from './routes/receipt.routes';
import dashboardRoutes from './routes/dashboard.routes';
import impactRoutes from './routes/impact.routes';
import recommendationRoutes from './routes/recommendation.routes';
import ecoTipsRoutes from './routes/eco-tips.routes';
import assistantRoutes from './routes/assistant.routes';
import demoRoutes from './routes/demo.routes';
import preferenceRoutes from './routes/preference.routes';
import { AppError } from './utils/app-error';
import { getDatabaseStatus } from './config/database';

const app: Application = express();

// ─── Middleware ────────────────────────────────────────────────────────────────

// Parse incoming JSON request bodies
app.use(express.json());

// Enable Cross-Origin Resource Sharing
const allowedOrigins = [env.FRONTEND_URL, 'http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'];
app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (like mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || env.NODE_ENV !== 'production') {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Request logging middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const level = res.statusCode >= 500 ? 'ERROR' : res.statusCode >= 400 ? 'WARN' : 'INFO';
    console.log(`[${level}] ${req.method} ${req.path} ${res.statusCode} ${duration}ms`);
  });
  next();
});

// ─── Routes ───────────────────────────────────────────────────────────────────

/**
 * API Root Handler
 * GET /api
 * Returns server information and API status
 */
app.get('/api', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'CarbonTrack API is running',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      receipts: '/api/receipts',
      dashboard: '/api/dashboard',
      impact: '/api/impact',
      recommendations: '/api/recommendations',
      ecoTips: '/api/eco-tips',
      assistant: '/api/assistant',
    },
    frontend: env.FRONTEND_URL,
  });
});

/**
 * Health Check
 * GET /api/health
 * Used to verify the server is up and reachable. Reports whether the API is
 * backed by the configured persistent MongoDB or the development in-memory
 * fallback so clients can surface storage status honestly.
 */
app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'CarbonTrack API is running',
    database: getDatabaseStatus(),
  });
});

/**
 * Authentication Routes
 * POST /api/auth/register - Register new user
 * POST /api/auth/login - Login user
 */
app.use('/api/auth', authRoutes);

/**
 * User Routes
 * GET /api/users/me - Get current user profile (protected)
 */
app.use('/api/users', userRoutes);

/**
 * Receipt Routes (Day 3 + Day 4)
 * POST /api/receipts/upload - Upload receipt image with OCR (protected)
 * POST /api/receipts - Create new receipt (protected)
 * GET /api/receipts - Get all user receipts (protected)
 * GET /api/receipts/:id - Get single receipt (protected)
 * PUT /api/receipts/:id - Update receipt (protected)
 * DELETE /api/receipts/:id - Delete receipt (protected)
 * GET /api/receipts/stats/summary - Get carbon summary (protected)
 */
app.use('/api/receipts', receiptRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/impact', impactRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/eco-tips', ecoTipsRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/demo', demoRoutes);
app.use('/api/preferences', preferenceRoutes);

// ─── Frontend Static Serving (when SERVE_FRONTEND=true) ────────────────────────
// Resolve the built frontend directory robustly for both execution modes:
//  - Compiled (dist/server.js): __dirname === backend/server/dist  → dist/public
//  - TS dev (tsx src/server.ts): __dirname === backend/server/src  → src/public
// Falls back to an explicit FRONTEND_DIST_PATH if provided.
let publicPath = env.FRONTEND_DIST_PATH;
if (!publicPath) {
  const candidate = path.join(__dirname, 'public');
  publicPath = candidate;
}
app.set('publicPath', publicPath);

if (env.SERVE_FRONTEND) {
  app.use(express.static(publicPath));
}

// ─── 404 Handler ──────────────────────────────────────────────────────────────

/**
 * Catch-all for any route not matched above.
 * Returns a structured 404 response instead of Express's default HTML page.
 * When SERVE_FRONTEND is enabled, serves the SPA for non-API routes.
 */
app.use((req: Request, res: Response) => {
  if (env.SERVE_FRONTEND && !req.path.startsWith('/api')) {
    const indexPath = path.join(app.get('publicPath'), 'index.html');
    return res.sendFile(indexPath);
  }
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────

/**
 * Basic error handler for Day 1.
 * Future days will expand this with custom error classes and detailed handling.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      code: err.code,
    });
    return;
  }

  console.error('Unhandled error:', err.message);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
});

export default app;
