import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { getRecommendationsData } from '../controllers/recommendation.controller';

const router = Router();

router.use(authenticate);
router.get('/', getRecommendationsData);

export default router;
