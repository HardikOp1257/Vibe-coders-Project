import { Router } from 'express';
import { demoLogin, demoReset } from '../controllers/demo.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

/**
 * POST /api/demo/login
 * One-click demo login (public) and POST /api/demo/reset (demo-only reset).
 */
router.post('/login', demoLogin);

router.post('/reset', authenticate, demoReset);

export default router;
