"""
Day 10 AI Service hardening tests.
Tests edge cases for the OCR extractor that are NOT covered by existing tests.
"""
import io
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from main import app

client = TestClient(app)


def _make_png(width: int = 10, height: int = 10, color: str = "white") -> bytes:
    """Helper to create a valid in-memory PNG."""
    image = Image.new("RGB", (width, height), color)
    buf = io.BytesIO()
    image.save(buf, format="PNG")
    return buf.getvalue()


def _make_jpeg(width: int = 10, height: int = 10) -> bytes:
    """Helper to create a valid in-memory JPEG."""
    image = Image.new("RGB", (width, height), "white")
    buf = io.BytesIO()
    image.save(buf, format="JPEG")
    return buf.getvalue()


# ─── Health ───────────────────────────────────────────────────────────────────

def test_day10_health_endpoint_still_correct() -> None:
    """Regression: health endpoint must still return correct shape."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "message" in data


# ─── Image validation ─────────────────────────────────────────────────────────

def test_day10_empty_bytes_returns_400_empty_file() -> None:
    """Empty file upload must return FILE_TOO_LARGE or EMPTY_FILE/CORRUPT_IMAGE."""
    response = client.post(
        "/ocr/extract",
        files={"image": ("empty.png", b"", "image/png")},
    )
    assert response.status_code == 400
    code = response.json()["detail"]["code"]
    assert code in ("EMPTY_FILE", "CORRUPT_IMAGE", "FILE_TOO_LARGE")


def test_day10_unsupported_mime_type_returns_400() -> None:
    """PDF or GIF upload must be rejected."""
    response = client.post(
        "/ocr/extract",
        files={"image": ("doc.pdf", b"%PDF-1.4 fake content", "application/pdf")},
    )
    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "UNSUPPORTED_FILE_TYPE"


def test_day10_jpeg_image_accepted() -> None:
    """Valid JPEG must pass validation in mock mode."""
    from ocr import extractor
    original = extractor.MOCK_MODE
    extractor.MOCK_MODE = True
    try:
        response = client.post(
            "/ocr/extract",
            files={"image": ("receipt.jpg", _make_jpeg(), "image/jpeg")},
        )
        assert response.status_code == 200
        assert response.json()["success"] is True
    finally:
        extractor.MOCK_MODE = original


def test_day10_corrupt_image_bytes_return_400() -> None:
    """Random bytes that are not a valid image must return CORRUPT_IMAGE."""
    response = client.post(
        "/ocr/extract",
        files={"image": ("receipt.png", b"\x00\x01\x02\x03\x04CORRUPT", "image/png")},
    )
    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "CORRUPT_IMAGE"


def test_day10_oversized_image_enforced_at_service_layer(monkeypatch) -> None:
    """Oversized payload is blocked at the extractor level."""
    from ocr import extractor
    monkeypatch.setattr(extractor, "MAX_FILE_SIZE", 5)
    response = client.post(
        "/ocr/extract",
        files={"image": ("receipt.png", b"123456", "image/png")},
    )
    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "FILE_TOO_LARGE"


# ─── Mock mode response contract ──────────────────────────────────────────────

def test_day10_mock_response_preserves_all_existing_fields(monkeypatch) -> None:
    """Mock extract must return all fields used by the Node backend."""
    from ocr import extractor
    monkeypatch.setattr(extractor, "MOCK_MODE", True)
    response = client.post(
        "/ocr/extract",
        files={"image": ("receipt.png", _make_png(), "image/png")},
    )
    assert response.status_code == 200
    data = response.json()["data"]
    # Core fields
    assert "merchant" in data
    assert "date" in data
    assert "total" in data
    assert isinstance(data["items"], list)
    assert len(data["items"]) > 0
    # AI metadata fields
    assert "rawText" in data
    assert "ocrQuality" in data
    assert "fieldConfidence" in data
    assert "receiptValidation" in data
    assert "analytics" in data
    # ocrQuality sub-fields
    assert "score" in data["ocrQuality"]
    assert "level" in data["ocrQuality"]
    assert "warnings" in data["ocrQuality"]
    # receiptValidation sub-fields
    assert "is_receipt" in data["receiptValidation"]
    assert "confidence" in data["receiptValidation"]
    # analytics sub-fields
    analytics = data["analytics"]
    assert "itemCount" in analytics
    assert "quantityTotal" in analytics
    assert "receiptCompleteness" in analytics
    assert "currency" in analytics
    assert "parsedReceiptTotal" in analytics
    assert "totalDetected" in analytics
    assert "qualityScore" in analytics
    assert "qualityLevel" in analytics
    assert "validationWarnings" in analytics
    assert "extractionSuccess" in analytics


def test_day10_mock_item_has_correct_carbon_category_fields(monkeypatch) -> None:
    """Mock items must include name, quantity, price, category for Node carbon calc."""
    from ocr import extractor
    monkeypatch.setattr(extractor, "MOCK_MODE", True)
    response = client.post(
        "/ocr/extract",
        files={"image": ("receipt.png", _make_png(), "image/png")},
    )
    item = response.json()["data"]["items"][0]
    assert "name" in item
    assert "quantity" in item
    assert "price" in item
    assert "category" in item
    assert item["quantity"] > 0


# ─── Empty OCR output ─────────────────────────────────────────────────────────

def test_day10_empty_ocr_text_returns_422(monkeypatch) -> None:
    """Empty Tesseract output must produce OCR_NO_TEXT 422."""
    from ocr import extractor

    monkeypatch.setattr(extractor, "MOCK_MODE", False)
    monkeypatch.setattr(extractor, "preprocess_image", lambda img: img)

    class FakeTesseract:
        class pytesseract:
            tesseract_cmd = "tesseract"

        @staticmethod
        def image_to_string(_img):
            return "   "  # only whitespace

    import sys
    monkeypatch.setitem(sys.modules, "pytesseract", FakeTesseract)

    response = client.post(
        "/ocr/extract",
        files={"image": ("receipt.png", _make_png(), "image/png")},
    )
    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "OCR_NO_TEXT"


# ─── OCR data quality ─────────────────────────────────────────────────────────

def test_day10_analytics_extraction_success_false_for_empty_input() -> None:
    """build_analytics with empty parsed data sets extractionSuccess=False."""
    from ocr.analytics import build_analytics
    parsed = {"merchant": None, "date": None, "total": None, "items": [], "rawText": ""}
    analytics = build_analytics("", parsed)
    assert analytics["extractionSuccess"] is False
    assert analytics["itemCount"] == 0
    assert analytics["totalDetected"] is False


def test_day10_quality_low_for_blank_text() -> None:
    """Blank/noise OCR text must produce low quality rating."""
    from ocr.quality import assess_ocr_quality
    from ocr.parser import parse_receipt_text
    for text in ["", "???###", "   "]:
        parsed = parse_receipt_text(text)
        quality = assess_ocr_quality(text, parsed)
        assert quality["level"] == "low"
        assert len(quality["warnings"]) > 0


def test_day10_validation_reject_non_receipt_text() -> None:
    """Non-receipt text must fail receipt validation."""
    from ocr.quality import validate_receipt
    from ocr.parser import parse_receipt_text
    parsed = parse_receipt_text("Hello world this is not a receipt")
    result = validate_receipt(parsed)
    assert result["is_receipt"] is False
    assert 0 <= result["confidence"] <= 1
