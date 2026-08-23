import { env } from '../config/env';
import { OcrServiceError } from '../utils/app-error';

export interface OcrServiceResponse {
  merchant: string;
  date: string;
  total: number;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
    category: string;
  }>;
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

interface OcrApiResponse {
  success: boolean;
  message?: string;
  data?: OcrServiceResponse;
  detail?: { code?: string; message?: string } | string;
}

/**
 * Send receipt image buffer to the OCR/AI service for extraction.
 */
export async function extractReceiptFromImage(
  buffer: Buffer,
  originalName: string,
  mimeType: string
): Promise<OcrServiceResponse> {
  const formData = new FormData();
  const blob = new Blob([buffer], { type: mimeType });
  formData.append('image', blob, originalName);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.OCR_TIMEOUT_MS);

  try {
    const response = await fetch(`${env.OCR_SERVICE_URL}/ocr/extract`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });

    let body: OcrApiResponse;
    try {
      body = (await response.json()) as OcrApiResponse;
    } catch {
      throw new OcrServiceError(
        'OCR service returned an invalid response',
        502,
        'OCR_INVALID_RESPONSE'
      );
    }

    if (!response.ok) {
      const detail = body.detail;
      const message =
        typeof detail === 'object' && detail?.message
          ? detail.message
          : body.message || 'OCR extraction failed';
      const code =
        typeof detail === 'object' && detail?.code ? detail.code : 'OCR_FAILED';

      if (response.status === 400) {
        throw new OcrServiceError(message, 400, code);
      }
      if (response.status === 422) {
        throw new OcrServiceError(message, 422, code);
      }
      if (response.status >= 500) {
        throw new OcrServiceError(
          'OCR service is temporarily unavailable',
          503,
          'OCR_SERVICE_UNAVAILABLE'
        );
      }
      throw new OcrServiceError(message, response.status, code);
    }

    if (!body.success || !body.data) {
      throw new OcrServiceError(
        body.message || 'OCR extraction failed',
        422,
        'OCR_FAILED'
      );
    }

    return body.data;
  } catch (error) {
    if (error instanceof OcrServiceError) {
      throw error;
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw new OcrServiceError(
        'OCR service request timed out',
        504,
        'OCR_TIMEOUT'
      );
    }
    throw new OcrServiceError(
      'OCR service is unavailable',
      503,
      'OCR_SERVICE_UNAVAILABLE'
    );
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Check if OCR service is reachable (used in tests).
 */
export async function checkOcrServiceHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${env.OCR_SERVICE_URL}/health`, {
      signal: AbortSignal.timeout(3000),
    });
    const body = (await response.json()) as { success?: boolean };
    return response.ok && body.success === true;
  } catch {
    return false;
  }
}
