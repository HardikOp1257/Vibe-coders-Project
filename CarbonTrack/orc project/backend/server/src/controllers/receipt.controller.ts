import { Request, Response } from 'express';
import {
  createReceipt,
  createReceiptFromOcr,
  getUserReceipts,
  getReceiptById,
  updateReceipt,
  deleteReceipt,
  getCarbonSummary,
  getMonthlyCarbon,
  getCategoryCarbon,
  getDashboardSummary,
  getDashboardMonthly,
  getDashboardCategories,
} from '../services/receipt.service';
import { extractReceiptFromImage } from '../services/ocr.service';
import { validateAndNormalizeOcrData } from '../utils/ocr-validator';
import { AppError, OcrServiceError } from '../utils/app-error';

/**
 * Upload Receipt Image with OCR
 * POST /api/receipts/upload
 * Accepts multipart/form-data with a receipt image, runs OCR, calculates carbon, saves receipt
 */
export async function upload(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    if (!req.file) {
      res.status(400).json({
        success: false,
        message: 'No image uploaded. Send multipart/form-data with field name "image".',
        code: 'NO_IMAGE',
      });
      return;
    }

    const ocrRaw = await extractReceiptFromImage(
      req.file.buffer,
      req.file.filename || req.file.originalname,
      req.file.mimetype
    );

    let normalized;
    try {
      normalized = validateAndNormalizeOcrData(ocrRaw);
    } catch (validationError) {
      const message =
        validationError instanceof Error
          ? validationError.message
          : 'Invalid OCR output';
      res.status(422).json({
        success: false,
        message,
        code: 'INVALID_OCR_OUTPUT',
      });
      return;
    }

    const result = await createReceiptFromOcr(userId, {
      merchant: normalized.merchant,
      date: normalized.date,
      total: normalized.total,
      category: normalized.category,
      currency: normalized.ocrMeta.analytics?.currency ?? 'INR',
      items: normalized.items,
    });

    res.status(201).json({
      success: true,
      message: 'Receipt uploaded and processed successfully',
      data: {
        receipt: result.receipt,
        carbonFootprint: result.carbonFootprint,
        ocr: {
          merchant: normalized.merchant,
          date: normalized.date,
          total: normalized.total,
          items: normalized.items,
          rawText: normalized.ocrMeta.rawText,
          mock: normalized.ocrMeta.mock,
          ocrQuality: normalized.ocrMeta.ocrQuality,
          fieldConfidence: normalized.ocrMeta.fieldConfidence,
          receiptValidation: normalized.ocrMeta.receiptValidation,
          analytics: normalized.ocrMeta.analytics,
        },
      },
    });
  } catch (error) {
    if (error instanceof OcrServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
        code: error.code,
      });
      return;
    }

    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
        code: error.code,
      });
      return;
    }

    console.error('Upload receipt error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while processing receipt upload',
    });
  }
}

/**
 * Create Receipt
 * POST /api/receipts
 * Creates a new receipt with carbon footprint calculation
 */
export async function create(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const { merchant, date, total, category, currency, items } = req.body;

    // Basic validation
    if (!merchant || !date || total === undefined || !category || !items) {
      res.status(400).json({
        success: false,
        message: 'Please provide merchant, date, total, category, and items',
      });
      return;
    }

    // Validate currency if provided
    const VALID_CURRENCIES = ['INR', 'USD', 'EUR'];
    if (currency !== undefined && !VALID_CURRENCIES.includes(String(currency).toUpperCase())) {
      res.status(400).json({
        success: false,
        message: 'Currency must be one of: INR, USD, EUR',
      });
      return;
    }

    // Validate total
    if (typeof total !== 'number' || !Number.isFinite(total) || total < 0) {
      res.status(400).json({
        success: false,
        message: 'Total must be a non-negative finite number',
      });
      return;
    }

    // Validate items array
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({
        success: false,
        message: 'Receipt must contain at least one item',
      });
      return;
    }

    // Validate each item
    for (const item of items) {
      if (!item.name || !item.category) {
        res.status(400).json({
          success: false,
          message: 'Each item must have a name and category',
        });
        return;
      }

      if (typeof item.quantity !== 'number' || !Number.isFinite(item.quantity) || item.quantity <= 0) {
        res.status(400).json({
          success: false,
          message: 'Item quantity must be greater than 0',
        });
        return;
      }

      if (typeof item.price !== 'number' || !Number.isFinite(item.price) || item.price < 0) {
        res.status(400).json({
          success: false,
          message: 'Item price cannot be negative',
        });
        return;
      }
    }

    // Create receipt
    const result = await createReceipt({
      userId,
      merchant,
      date,
      total,
      category,
      currency,
      items,
    });

    res.status(201).json({
      success: true,
      message: 'Receipt created successfully',
      data: result,
    });
  } catch (error) {
    console.error('Create receipt error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while creating receipt',
    });
  }
}

/**
 * Get All User Receipts
 * GET /api/receipts
 * Returns paginated list of user's receipts with filtering options
 */
export async function getAll(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    // Parse pagination parameters — explicitly check raw values to catch malformed input
    const parsePositiveInteger = (raw: unknown, defaultValue: number): number => {
      if (raw === undefined) return defaultValue;
      if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return Number.NaN;
      return Number(raw);
    };
    const page = parsePositiveInteger(req.query.page, 1);
    const limit = parsePositiveInteger(req.query.limit, 10);

    // Parse filter parameters with date range validation
    const category = req.query.category as string | undefined;
    const startDate = req.query.startDate
      ? new Date(req.query.startDate as string)
      : undefined;
    const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

    // Validate date parameters
    if (startDate && Number.isNaN(startDate.getTime())) {
      res.status(400).json({
        success: false,
        message: 'startDate must be a valid date (YYYY-MM-DD format)',
      });
      return;
    }

    if (endDate && Number.isNaN(endDate.getTime())) {
      res.status(400).json({
        success: false,
        message: 'endDate must be a valid date (YYYY-MM-DD format)',
      });
      return;
    }

    // Validate date ranges
    const now = new Date();
    const maxPastDate = new Date(now.getFullYear() - 100, now.getMonth(), now.getDate());

    if (startDate && startDate > now) {
      res.status(400).json({
        success: false,
        message: 'startDate cannot be in the future',
      });
      return;
    }

    if (startDate && startDate < maxPastDate) {
      res.status(400).json({
        success: false,
        message: 'startDate is too far in the past',
      });
      return;
    }

    if (endDate && endDate > now) {
      res.status(400).json({
        success: false,
        message: 'endDate cannot be in the future',
      });
      return;
    }

    if (startDate && endDate && startDate > endDate) {
      res.status(400).json({
        success: false,
        message: 'startDate must not be after endDate',
      });
      return;
    }

    // Validate pagination — catches NaN (non-numeric strings), 0, and negatives
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1) {
      res.status(400).json({
        success: false,
        message: 'Page and limit must be positive numbers',
      });
      return;
    }

    // Get receipts
    const result = await getUserReceipts(userId, {
      page,
      limit,
      category,
      startDate,
      endDate,
    });

    res.status(200).json({
      success: true,
      data: result,
      receipts: result.receipts,
      pagination: result.pagination,
      totalCarbonFootprint: result.totalCarbonFootprint,
    });
  } catch (error) {
    console.error('Get receipts error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching receipts',
    });
  }
}

/**
 * Get Single Receipt
 * GET /api/receipts/:id
 * Returns a single receipt with carbon footprint details
 */
export async function getOne(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const receiptId = req.params.id;

    // Get receipt
    const result = await getReceiptById(receiptId, userId);

    if (!result) {
      res.status(404).json({
        success: false,
        message: 'Receipt not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Get receipt error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching receipt',
    });
  }
}

/**
 * Update Receipt
 * PUT /api/receipts/:id
 * Updates a receipt and recalculates carbon footprint if items changed
 */
export async function update(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const receiptId = req.params.id;
    const { merchant, date, total, category, currency, items } = req.body;

    // Validate if any field is provided
    if (!merchant && !date && total === undefined && !category && !currency && !items) {
      res.status(400).json({
        success: false,
        message: 'Please provide at least one field to update',
      });
      return;
    }

    // Validate currency if provided
    const VALID_CURRENCIES = ['INR', 'USD', 'EUR'];
    if (currency !== undefined && !VALID_CURRENCIES.includes(String(currency).toUpperCase())) {
      res.status(400).json({
        success: false,
        message: 'Currency must be one of: INR, USD, EUR',
      });
      return;
    }

    // Validate total if provided
    if (total !== undefined && (typeof total !== 'number' || !Number.isFinite(total) || total < 0)) {
      res.status(400).json({
        success: false,
        message: 'Total must be a non-negative finite number',
      });
      return;
    }

    // Validate items if provided
    if (items !== undefined) {
      if (!Array.isArray(items) || items.length === 0) {
        res.status(400).json({
          success: false,
          message: 'Receipt must contain at least one item',
        });
        return;
      }

      for (const item of items) {
        if (!item.name || !item.category) {
          res.status(400).json({
            success: false,
            message: 'Each item must have a name and category',
          });
          return;
        }

        if (typeof item.quantity !== 'number' || !Number.isFinite(item.quantity) || item.quantity <= 0) {
          res.status(400).json({
            success: false,
            message: 'Item quantity must be greater than 0',
          });
          return;
        }

        if (typeof item.price !== 'number' || !Number.isFinite(item.price) || item.price < 0) {
          res.status(400).json({
            success: false,
            message: 'Item price cannot be negative',
          });
          return;
        }
      }
    }

    // Update receipt
    const result = await updateReceipt(receiptId, userId, {
      merchant,
      date,
      total,
      category,
      currency,
      items,
    });

    if (!result) {
      res.status(404).json({
        success: false,
        message: 'Receipt not found or you do not have permission to update it',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Receipt updated successfully',
      data: result,
    });
  } catch (error) {
    console.error('Update receipt error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while updating receipt',
    });
  }
}

/**
 * Delete Receipt
 * DELETE /api/receipts/:id
 * Deletes a receipt (only if user is owner)
 */
export async function remove(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const receiptId = req.params.id;

    // Delete receipt
    const deleted = await deleteReceipt(receiptId, userId);

    if (!deleted) {
      res.status(404).json({
        success: false,
        message: 'Receipt not found or you do not have permission to delete it',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Receipt deleted successfully',
    });
  } catch (error) {
    console.error('Delete receipt error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while deleting receipt',
    });
  }
}

/**
 * Get Carbon Summary
 * GET /api/receipts/stats/summary
 * Returns carbon footprint statistics for the user
 */
export async function getSummary(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    // Parse period parameter
    const period = (req.query.period as string) || 'month';
    const validPeriods = ['week', 'month', 'year', 'all'];

    if (!validPeriods.includes(period)) {
      res.status(400).json({
        success: false,
        message: 'Period must be one of: week, month, year, all',
      });
      return;
    }

    // Get summary
    const summary = await getCarbonSummary(
      userId,
      period as 'week' | 'month' | 'year' | 'all'
    );

    res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error('Get carbon summary error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching carbon summary',
    });
  }
}

/** Get calendar-month carbon totals for the authenticated user. */
export async function getMonthly(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    res.status(200).json({ success: true, data: { months: await getMonthlyCarbon(userId) } });
  } catch (error) {
    console.error('Get monthly carbon error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while fetching monthly carbon data' });
  }
}

/** Get receipt-category carbon totals for the authenticated user. */
export async function getCategories(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    res.status(200).json({ success: true, data: { categories: await getCategoryCarbon(userId) } });
  } catch (error) {
    console.error('Get category carbon error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while fetching category carbon data' });
  }
}

export async function getDashboardSummaryData(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }
    res.status(200).json({ success: true, data: await getDashboardSummary(userId) });
  } catch (error) {
    console.error('Get dashboard summary error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while fetching dashboard summary' });
  }
}

export async function getDashboardMonthlyData(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }
    res.status(200).json({ success: true, data: { months: await getDashboardMonthly(userId) } });
  } catch (error) {
    console.error('Get dashboard monthly error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while fetching dashboard monthly data' });
  }
}

export async function getDashboardCategoryData(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }
    res.status(200).json({ success: true, data: { categories: await getDashboardCategories(userId) } });
  } catch (error) {
    console.error('Get dashboard categories error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while fetching dashboard categories' });
  }
}
