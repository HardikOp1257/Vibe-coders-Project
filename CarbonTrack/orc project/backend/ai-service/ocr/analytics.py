"""Deterministic receipt analytics metadata for downstream consumers."""

from __future__ import annotations

import re
from typing import Any

from .quality import assess_ocr_quality, validate_receipt


def detect_currency(text: str) -> str | None:
    """Return the first explicit currency marker found in OCR text."""
    if "₹" in text or re.search(r"\brs\.?\b", text, re.IGNORECASE):
        return "INR"
    if re.search(r"\binr\b", text, re.IGNORECASE):
        return "INR"
    if "$" in text or re.search(r"\busd\b", text, re.IGNORECASE):
        return "USD"
    if "€" in text or re.search(r"\beur\b", text, re.IGNORECASE):
        return "EUR"
    return None


def build_analytics(text: str, parsed: dict[str, Any]) -> dict[str, Any]:
    """Build stable, heuristic analytics without external services or ML."""
    items = parsed.get("items") or []
    quality = assess_ocr_quality(text, parsed)
    validation = validate_receipt(parsed)
    total_detected = bool(re.search(r"\b(?:total|amount\s+due|grand\s+total|net\s+total)\b", text, re.IGNORECASE))
    return {
        "itemCount": len(items),
        "quantityTotal": round(sum(float(item.get("quantity", 0)) for item in items), 2),
        "receiptCompleteness": validation["confidence"],
        "currency": detect_currency(text),
        "parsedReceiptTotal": parsed.get("total"),
        "totalDetected": total_detected,
        "qualityScore": quality["score"],
        "qualityLevel": quality["level"],
        "validationWarnings": [*quality["warnings"], *validation["warnings"]],
        "extractionSuccess": bool(parsed.get("merchant") and parsed.get("date") and items and parsed.get("total") is not None),
    }
