import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  getTips,
  getDaily,
  getTipCategories,
  getPersonalized,
} from '../controllers/eco-tips.controller';

const router = Router();

// Public routes
router.get('/', getTips);
router.get('/daily', getDaily);
router.get('/categories', getTipCategories);

// Protected personalized route
router.get('/personalized', authenticate, getPersonalized);

export default router;
