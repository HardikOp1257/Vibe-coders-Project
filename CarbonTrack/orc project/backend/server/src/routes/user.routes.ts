import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  getCurrentUser,
  updateCurrentUser,
  changePassword,
} from '../controllers/user.controller';

const router = Router();

/**
 * GET /api/users/me
 * Get current authenticated user's profile
 * Requires JWT authentication
 */
router.get('/me', authenticate, getCurrentUser);

/**
 * PUT /api/users/me
 * Update current authenticated user's display name
 * Requires JWT authentication
 */
router.put('/me', authenticate, updateCurrentUser);

/**
 * POST /api/users/change-password
 * Change the authenticated user's password (verified via JWT)
 * Requires JWT authentication
 */
router.post('/change-password', authenticate, changePassword);

export default router;
