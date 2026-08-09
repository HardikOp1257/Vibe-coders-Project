import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  create,
  getAll,
  getOne,
  update,
  remove,
  getSummary,
} from '../controllers/receipt.controller';

const router = Router();

// All receipt routes require authentication
router.use(authenticate);

/**
 * GET /api/receipts/stats/summary
 * Get carbon footprint summary statistics
 * MUST be defined before /:id route to avoid conflict
 */
router.get('/stats/summary', getSummary);

/**
 * POST /api/receipts
 * Create a new receipt
 */
router.post('/', create);

/**
 * GET /api/receipts
 * Get all receipts for authenticated user (with pagination and filtering)
 */
router.get('/', getAll);

/**
 * GET /api/receipts/:id
 * Get a single receipt by ID
 */
router.get('/:id', getOne);

/**
 * PUT /api/receipts/:id
 * Update a receipt
 */
router.put('/:id', update);

/**
 * DELETE /api/receipts/:id
 * Delete a receipt
 */
router.delete('/:id', remove);

export default router;
