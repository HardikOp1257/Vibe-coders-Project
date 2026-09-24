import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { env } from './config/env';
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import receiptRoutes from './routes/receipt.routes';
import dashboardRoutes from './routes/dashboard.routes';
import impactRoutes from './routes/impact.routes';
import recommendationRoutes from './routes/recommendation.routes';
import ecoTipsRoutes from './routes/eco-tips.routes';
import assistantRoutes from './routes/assistant.routes';
import { AppError } from './utils/app-error';
import mongoose from 'mongoose';
import User from './models/User';
import Receipt from './models/Receipt';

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
 * API Root Handlers
 * GET / and GET /api
 * Returns server information and API status
 */
app.get(['/', '/api'], (_req: Request, res: Response) => {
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
 * Database Inspector Endpoint
 * GET /api/database
 * Allows viewing database state, collections, users, and receipts in real time
 */
app.get('/api/database', async (_req: Request, res: Response) => {
  try {
    const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    const dbState = states[mongoose.connection.readyState] || 'unknown';
    const collections = await mongoose.connection.db?.listCollections().toArray();
    const users = await User.find({}, '-password').lean();
    const receipts = await Receipt.find({}).sort({ createdAt: -1 }).lean();

    res.status(200).json({
      success: true,
      database: {
        status: dbState,
        name: mongoose.connection.name,
        host: mongoose.connection.host,
        port: mongoose.connection.port,
        collections: collections?.map((c) => c.name) || [],
      },
      counts: {
        users: users.length,
        receipts: receipts.length,
      },
      data: {
        users,
        receipts,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown database error';
    res.status(500).json({ success: false, error: message });
  }
});

/**
 * Health Check
 * GET /api/health
 * Used to verify the server is up and reachable.
 */
app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'CarbonTrack API is running',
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

// ─── 404 Handler ──────────────────────────────────────────────────────────────

/**
 * Catch-all for any route not matched above.
 * Returns a structured 404 response instead of Express's default HTML page.
 */
app.use((_req: Request, res: Response) => {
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
