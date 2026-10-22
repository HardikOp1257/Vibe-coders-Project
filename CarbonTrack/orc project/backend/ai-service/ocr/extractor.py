"""
Receipt image validation and OCR extraction.
"""

from __future__ import annotations

import io
import os
from typing import Any

from PIL import Image, ImageEnhance, ImageFilter, UnidentifiedImageError

from .parser import parse_receipt_text
from .quality import assess_field_confidence, assess_ocr_quality, validate_receipt
from .analytics import build_analytics

ALLOWED_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png"}
MAX_FILE_SIZE = int(os.getenv("OCR_MAX_FILE_SIZE", str(5 * 1024 * 1024)))
MOCK_MODE = os.getenv("OCR_MOCK_MODE", "false").lower() == "true"


class OcrValidationError(Exception):
    """Raised when the uploaded image fails validation."""

    def __init__(self, message: str, code: str = "INVALID_IMAGE"):
        super().__init__(message)
        self.code = code


class OcrExtractionError(Exception):
    """Raised when OCR processing fails."""

    def __init__(self, message: str, code: str = "OCR_FAILED"):
        super().__init__(message)
        self.code = code


def validate_image(content: bytes, content_type: str | None) -> None:
    """Validate file type, size, and image integrity."""
    if not content:
        raise OcrValidationError("Empty file uploaded", "EMPTY_FILE")

    if len(content) > MAX_FILE_SIZE:
        raise OcrValidationError(
            f"File exceeds maximum size of {MAX_FILE_SIZE} bytes",
            "FILE_TOO_LARGE",
        )

    if content_type and content_type.lower() not in ALLOWED_MIME_TYPES:
        raise OcrValidationError(
            "Unsupported file type. Allowed: JPG, JPEG, PNG",
            "UNSUPPORTED_FILE_TYPE",
        )

    try:
        with Image.open(io.BytesIO(content)) as img:
            img.verify()
        with Image.open(io.BytesIO(content)) as img:
            img.load()
            if img.format not in {"JPEG", "PNG"}:
                raise OcrValidationError(
                    "Unsupported image format. Allowed: JPG, JPEG, PNG",
                    "UNSUPPORTED_FILE_TYPE",
                )
    except UnidentifiedImageError as exc:
        raise OcrValidationError("Corrupt or invalid image file", "CORRUPT_IMAGE") from exc
    except OcrValidationError:
        raise
    except Exception as exc:
        raise OcrValidationError("Corrupt or invalid image file", "CORRUPT_IMAGE") from exc


def _mock_extract() -> dict[str, Any]:
    """Return deterministic mock data for testing without Tesseract."""
    result = {
        "merchant": "Example Store",
        "date": "2026-08-14",
        "total": 260.0,
        "items": [
            {
                "name": "Milk",
                "quantity": 2,
                "price": 130.0,
                "category": "milk",
            }
        ],
        "rawText": "Example Store\n2026-08-14\nMilk x 2 130.00\nTotal: 260.00",
        "mock": True,
    }
    result["ocrQuality"] = assess_ocr_quality(result["rawText"], result)
    result["fieldConfidence"] = assess_field_confidence(result["rawText"], result)
    result["receiptValidation"] = validate_receipt(result)
    result["analytics"] = build_analytics(result["rawText"], result)
    return result


def preprocess_image(image: Image.Image) -> Image.Image:
    """Apply conservative preprocessing that improves receipt text contrast."""
    if image.mode not in ("RGB", "L"):
        image = image.convert("RGB")
    width, height = image.size
    if width < 1200:
        scale = 1200 / max(width, 1)
        image = image.resize((1200, max(1, int(height * scale))), Image.Resampling.LANCZOS)
    grayscale = image.convert("L")
    enhanced = ImageEnhance.Contrast(grayscale).enhance(1.5)
    return enhanced.filter(ImageFilter.SHARPEN)


def extract_receipt_data(content: bytes, content_type: str | None) -> dict[str, Any]:
    """Validate image and extract structured receipt data."""
    validate_image(content, content_type)

    if MOCK_MODE:
        return _mock_extract()

    try:
        import pytesseract
        tesseract_cmd = os.getenv("TESSERACT_CMD")
        if not tesseract_cmd:
            for win_path in [
                r"C:\Program Files\Tesseract-OCR\tesseract.exe",
                r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
            ]:
                if os.path.isfile(win_path):
                    tesseract_cmd = win_path
                    break
        if tesseract_cmd:
            pytesseract.pytesseract.tesseract_cmd = tesseract_cmd
    except ImportError as exc:
        raise OcrExtractionError(
            "OCR engine not available on server",
            "OCR_ENGINE_UNAVAILABLE",
        ) from exc

    try:
        with Image.open(io.BytesIO(content)) as img:
            processed = preprocess_image(img)
            raw_text = pytesseract.image_to_string(processed)
    except pytesseract.TesseractNotFoundError as exc:
        raise OcrExtractionError(
            "OCR engine not installed. Set OCR_MOCK_MODE=true for development.",
            "OCR_ENGINE_UNAVAILABLE",
        ) from exc
    except Exception as exc:
        raise OcrExtractionError(f"OCR processing failed: {exc}", "OCR_FAILED") from exc

    if not raw_text or not raw_text.strip():
        raise OcrExtractionError("No text could be extracted from image", "OCR_NO_TEXT")

    parsed = parse_receipt_text(raw_text)

    if not parsed.get("merchant"):
        raise OcrExtractionError("Could not extract merchant from receipt", "MISSING_MERCHANT")

    if not parsed.get("date"):
        raise OcrExtractionError("Could not extract date from receipt", "MISSING_DATE")

    if not parsed.get("items"):
        raise OcrExtractionError("Could not extract items from receipt", "MISSING_ITEMS")

    if parsed.get("total") is None or parsed["total"] < 0:
        raise OcrExtractionError("Could not extract valid total from receipt", "INVALID_TOTAL")

    parsed["ocrQuality"] = assess_ocr_quality(parsed["rawText"], parsed)
    parsed["fieldConfidence"] = assess_field_confidence(parsed["rawText"], parsed)
    parsed["receiptValidation"] = validate_receipt(parsed)
    parsed["analytics"] = build_analytics(parsed["rawText"], parsed)
    return parsed
