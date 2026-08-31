import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { getImpactData, getCarbonScoreData } from '../controllers/impact.controller';

const router = Router();

router.use(authenticate);
router.get('/', getImpactData);
router.get('/score', getCarbonScoreData);

export default router;
