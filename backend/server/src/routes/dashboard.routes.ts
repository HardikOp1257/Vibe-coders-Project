import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  getDashboardSummaryData,
  getDashboardMonthlyData,
  getDashboardCategoryData,
} from '../controllers/receipt.controller';
import { getImpactData } from '../controllers/impact.controller';
import { getRecommendationsData } from '../controllers/recommendation.controller';

const router = Router();

router.use(authenticate);
router.get('/summary', getDashboardSummaryData);
router.get('/monthly', getDashboardMonthlyData);
router.get('/categories', getDashboardCategoryData);
router.get('/impact', getImpactData);
router.get('/recommendations', getRecommendationsData);

export default router;