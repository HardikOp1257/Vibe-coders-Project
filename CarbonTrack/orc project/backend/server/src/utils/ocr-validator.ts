/**
 * OCR output validation and normalization utilities.
 */

export interface OcrExtractedItem {
  name: string;
  quantity: number;
  quantityEstimated: boolean;
  price: number;
  category: string;
}

export interface OcrExtractedData {
  merchant: string;
  date: string;
  total: number;
  items: OcrExtractedItem[];
  rawText?: string;
  mock?: boolean;
  ocrQuality?: {
    score: number;
    level: string;
    warnings: string[];
  };
  fieldConfidence?: Record<string, unknown>;
  receiptValidation?: {
    is_receipt: boolean;
    confidence: number;
    warnings: string[];
  };
  analytics?: {
    itemCount: number;
    quantityTotal: number;
    receiptCompleteness: number;
    currency: string | null;
    parsedReceiptTotal: number | null;
    totalDetected: boolean;
    qualityScore: number;
    qualityLevel: string;
    validationWarnings: string[];
    extractionSuccess: boolean;
  };
}

export interface NormalizedReceiptData {
  merchant: string;
  date: string;
  total: number;
  category: string;
  items: OcrExtractedItem[];
  ocrMeta: {
    rawText?: string;
    mock?: boolean;
    ocrQuality?: OcrExtractedData['ocrQuality'];
    fieldConfidence?: OcrExtractedData['fieldConfidence'];
    receiptValidation?: OcrExtractedData['receiptValidation'];
    analytics?: OcrExtractedData['analytics'];
  };
}

const RECEIPT_CATEGORIES = [
  'groceries',
  'transport',
  'electronics',
  'clothing',
  'dining',
  'utilities',
  'other',
] as const;

const GROCERY_ITEM_CATEGORIES = new Set([
  'milk', 'beef', 'chicken', 'pork', 'fish', 'cheese', 'eggs', 'bread',
  'vegetables', 'fruits', 'coffee', 'rice', 'pasta', 'water', 'soda',
  'beer', 'wine', 'dairy', 'meat', 'grains', 'beans', 'lentils', 'nuts',
  'tofu', 'juice', 'tea', 'seafood', 'lamb', 'turkey', 'butter', 'yogurt',
]);

const ELECTRONICS_CATEGORIES = new Set([
  'phone', 'laptop', 'tablet', 'monitor', 'keyboard', 'mouse', 'electronics',
]);

const CLOTHING_CATEGORIES = new Set([
  'shirt', 'pants', 'dress', 'shoes', 'jacket', 'clothing',
]);

const TRANSPORT_CATEGORIES = new Set(['fuel', 'gasoline', 'diesel', 'transport']);

const UTILITIES_CATEGORIES = new Set(['electricity', 'gas', 'utilities']);

/**
 * Infer top-level receipt category from item categories.
 */
export function inferReceiptCategory(items: OcrExtractedItem[]): string {
  const counts = new Map<string, number>();

  for (const item of items) {
    const cat = item.category.toLowerCase();
    let receiptCat = 'other';

    if (GROCERY_ITEM_CATEGORIES.has(cat)) receiptCat = 'groceries';
    else if (ELECTRONICS_CATEGORIES.has(cat)) receiptCat = 'electronics';
    else if (CLOTHING_CATEGORIES.has(cat)) receiptCat = 'clothing';
    else if (TRANSPORT_CATEGORIES.has(cat)) receiptCat = 'transport';
    else if (UTILITIES_CATEGORIES.has(cat)) receiptCat = 'utilities';

    counts.set(receiptCat, (counts.get(receiptCat) || 0) + 1);
  }

  let best = 'groceries';
  let bestCount = 0;
  for (const [cat, count] of counts) {
    if (count > bestCount) {
      best = cat;
      bestCount = count;
    }
  }

  return RECEIPT_CATEGORIES.includes(best as (typeof RECEIPT_CATEGORIES)[number])
    ? best
    : 'other';
}

function parseDate(dateStr: string): Date | null {
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function sanitizeString(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Invalid OCR output: ${field} is required`);
  }
  return value.trim().replace(/\s+/g, ' ');
}

function sanitizeNumber(value: unknown, field: string, min = 0): number {
  const num = typeof value === 'string' ? Number(value.trim()) : value;
  if (typeof num !== 'number' || !Number.isFinite(num) || num < min) {
    throw new Error(`Invalid OCR output: ${field} must be a valid number >= ${min}`);
  }
  return num;
}

/**
 * Validate and normalize raw OCR service response into receipt creation data.
 */
export function validateAndNormalizeOcrData(raw: unknown): NormalizedReceiptData {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid OCR output: expected structured object');
  }

  const data = raw as Record<string, unknown>;

  const merchant = typeof data.merchant === 'string' && data.merchant.trim()
    ? sanitizeString(data.merchant, 'merchant')
    : 'Unknown Store';
  const parsedDate = typeof data.date === 'string' ? parseDate(data.date) : null;
  const date = (parsedDate ?? new Date()).toISOString();

  if (!Array.isArray(data.items)) {
    throw new Error('Invalid OCR output: items must be an array');
  }

  const items: OcrExtractedItem[] = [];
  for (const [index, item] of data.items.entries()) {
    try {
      if (!item || typeof item !== 'object') continue;

      const row = item as Record<string, unknown>;
      const name = sanitizeString(row.name, `items[${index}].name`);
      const quantityEstimated = row.quantity === undefined;
      const quantity = row.quantity !== undefined
        ? sanitizeNumber(row.quantity, `items[${index}].quantity`, 0.01)
        : 1;
      const price = row.price !== undefined
        ? sanitizeNumber(row.price, `items[${index}].price`)
        : 0;
      const category = row.category
        ? sanitizeString(row.category, `items[${index}].category`).toLowerCase()
        : 'other';

      items.push({ name, quantity, quantityEstimated, price, category });
    } catch (error) {
      // Log skipped items for debugging
      console.warn(`[OCR Validator] Skipped invalid item at index ${index}:`, error instanceof Error ? error.message : String(error));
    }
  }

  if (items.length === 0) {
    throw new Error('Invalid OCR output: no valid receipt items extracted');
  }

  let total = 0;
  if (data.total !== undefined) {
    try {
      total = sanitizeNumber(data.total, 'total');
    } catch {
      total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    }
  } else {
    total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  const category = inferReceiptCategory(items);

  return {
    merchant,
    date,
    total,
    category,
    items,
    ocrMeta: {
      rawText: typeof data.rawText === 'string' ? data.rawText : undefined,
      mock: data.mock === true,
      ocrQuality: data.ocrQuality as OcrExtractedData['ocrQuality'],
      fieldConfidence: data.fieldConfidence as OcrExtractedData['fieldConfidence'],
      receiptValidation: data.receiptValidation as OcrExtractedData['receiptValidation'],
      analytics: data.analytics as OcrExtractedData['analytics'],
    },
  };
}
