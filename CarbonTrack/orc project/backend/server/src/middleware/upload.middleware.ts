import multer from 'multer';
import path from 'path';
import { randomUUID } from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';

const ALLOWED_MIME_TYPES = new Set(env.UPLOAD_ALLOWED_MIME_TYPES);

/**
 * Generate a safe filename from original name and UUID.
 */
function safeFilename(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase();
  const safeExt = ['.jpg', '.jpeg', '.png'].includes(ext) ? ext : '.jpg';
  return `${randomUUID()}${safeExt}`;
}

const storage = multer.memoryStorage();

const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    cb(new Error('UNSUPPORTED_FILE_TYPE'));
    return;
  }
  cb(null, true);
};

/**
 * Multer middleware for single receipt image upload.
 * Uses memory storage — images are not persisted to disk.
 */
export const receiptUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.UPLOAD_MAX_FILE_SIZE,
    files: 1,
  },
}).single('image');

/**
 * Attach a safe filename to the uploaded file for OCR forwarding.
 */
export function attachSafeFilename(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (req.file) {
    req.file.filename = safeFilename(req.file.originalname);
  }
  next();
}
