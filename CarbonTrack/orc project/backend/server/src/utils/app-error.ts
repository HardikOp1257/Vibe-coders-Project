/**
 * Application error with HTTP status code for consistent error handling.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode: number = 500, code: string = 'INTERNAL_ERROR') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, code: string = 'VALIDATION_ERROR') {
    super(message, 400, code);
    this.name = 'ValidationError';
  }
}

export class OcrServiceError extends AppError {
  constructor(message: string, statusCode: number = 502, code: string = 'OCR_FAILED') {
    super(message, statusCode, code);
    this.name = 'OcrServiceError';
  }
}
