import { Router } from 'express';
import { register, login } from '../controllers/auth.controller';

const router = Router();

/**
 * POST /api/auth/register
 * Register a new user account
 */
router.post('/register', register);

/**
 * POST /api/auth/login
 * Login with email and password
 */
router.post('/login', login);

export default router;
