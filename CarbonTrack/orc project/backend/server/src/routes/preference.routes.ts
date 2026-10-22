import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  getPreferences,
  upsertSwap,
  updateEcoTipAction,
} from '../controllers/preference.controller';

const router = Router();

/**
 * User preferences (persisted, account-scoped)
 * GET /api/preferences - list swaps + eco-tip actions
 * PUT /api/preferences/swaps/:id - set swap status
 * PUT /api/preferences/eco-tips/:id - set eco-tip bookmark/like/completed
 * All require authentication.
 */
router.get('/', authenticate, getPreferences);
router.put('/swaps/:id', authenticate, upsertSwap);
router.put('/eco-tips/:id', authenticate, updateEcoTipAction);

export default router;
