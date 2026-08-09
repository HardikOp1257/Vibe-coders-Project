import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { getCurrentUser } from '../controllers/user.controller';

const router = Router();

/**
 * GET /api/users/me
 * Get current authenticated user's profile
 * Requires JWT authentication
 */
router.get('/me', authenticate, getCurrentUser);

export default router;
