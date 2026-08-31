import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { chat } from '../controllers/assistant.controller';

const router = Router();

router.use(authenticate);
router.post('/chat', chat);

export default router;
