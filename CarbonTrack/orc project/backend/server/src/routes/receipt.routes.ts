import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { receiptUpload, attachSafeFilename } from '../middleware/upload.middleware';
import {
  create,
  upload,
  getAll,
  getOne,
  update,
  remove,
  getSummary,
  getMonthly,
  getCategories,
} from '../controllers/receipt.controller';

const router = Router();

// All receipt routes require authentication
router.use(authenticate);

/**
 * Multer error handler wrapper for upload route
 */
function handleUpload(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  receiptUpload(req, res, (err: unknown) => {
    if (err) {
      const multerErr = err as { code?: string; message?: string };
      if (multerErr.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({
          success: false,
          message: 'File exceeds maximum upload size',
          code: 'FILE_TOO_LARGE',
        });
        return;
      }
      if (multerErr.message === 'UNSUPPORTED_FILE_TYPE') {
        res.status(400).json({
          success: false,
          message: 'Unsupported file type. Allowed: JPG, JPEG, PNG',
          code: 'UNSUPPORTED_FILE_TYPE',
        });
        return;
      }
      res.status(400).json({
        success: false,
        message: multerErr.message || 'File upload failed',
        code: 'UPLOAD_ERROR',
      });
      return;
    }
    next();
  });
}

/**
 * GET /api/receipts/stats/summary
 * Get carbon footprint summary statistics
 * MUST be defined before /:id route to avoid conflict
 */
router.get('/stats/summary', getSummary);
router.get('/stats/monthly', getMonthly);
router.get('/stats/categories', getCategories);

/**
 * POST /api/receipts/upload
 * Upload receipt image, run OCR, calculate carbon, save receipt
 */
router.post('/upload', handleUpload, attachSafeFilename, upload);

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
