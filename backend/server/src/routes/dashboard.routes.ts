import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  getDashboardSummaryData,
  getDashboardMonthlyData,
  getDashboardCategoryData,
} from '../controllers/receipt.controller';

const router = Router();

router.use(authenticate);
router.get('/summary', getDashboardSummaryData);
router.get('/monthly', getDashboardMonthlyData);
router.get('/categories', getDashboardCategoryData);

export default router;