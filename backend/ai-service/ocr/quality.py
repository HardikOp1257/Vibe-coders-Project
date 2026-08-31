"""Deterministic OCR quality and receipt validation heuristics."""

from __future__ import annotations

import re
from typing import Any

from .parser import parse_date, parse_total


def _bounded(value: float) -> float:
    return round(max(0.0, min(1.0, value)), 2)


def assess_ocr_quality(text: str, parsed: dict[str, Any]) -> dict[str, Any]:
    """Score OCR evidence; this is heuristic, not a calibrated ML confidence."""
    lines = [line for line in text.splitlines() if line.strip()]
    items = parsed.get("items") or []
    signals = [
        bool(text.strip()),
        len(text.strip()) >= 20,
        len(lines) >= 3,
        bool(parsed.get("merchant")),
        bool(parsed.get("date")),
        parsed.get("total") is not None,
        bool(items),
        any(re.search(r"\d+(?:[.,]\d{1,2})?", line) for line in lines),
    ]
    score = _bounded(sum(signals) / len(signals))
    warnings: list[str] = []
    if not text.strip():
        warnings.append("OCR text is empty")
    if not parsed.get("merchant"):
        warnings.append("Merchant was not detected")
    if not parsed.get("date"):
        warnings.append("Receipt date was not detected")
    if parsed.get("total") is None:
        warnings.append("Receipt total was not detected")
    if not items:
        warnings.append("No receipt items were detected")
    if len(text.strip()) < 20:
        warnings.append("OCR text is unusually short")
    if re.search(r"[^\x09\x0a\x0d\x20-\x7e₹]", text):
        warnings.append("OCR text contains unusual characters")
    level = "high" if score >= 0.75 else "medium" if score >= 0.5 else "low"
    return {"score": score, "level": level, "warnings": warnings}


def assess_field_confidence(text: str, parsed: dict[str, Any]) -> dict[str, Any]:
    """Return bounded confidence values based on observable parser evidence."""
    lines = [line for line in text.splitlines() if line.strip()]
    items = parsed.get("items") or []
    merchant = parsed.get("merchant")
    date = parsed.get("date")
    total = parsed.get("total")
    return {
        "merchant": {"value": merchant, "confidence": _bounded(0.9 if merchant and len(lines) >= 2 else 0.55 if merchant else 0.0)},
        "date": {"value": date, "confidence": _bounded(0.95 if date and parse_date(text) else 0.0)},
        "total": {"value": total, "confidence": _bounded(0.9 if total is not None and parse_total(text) is not None else 0.65 if total is not None else 0.0)},
        "items": {"value": items, "confidence": _bounded(0.9 if len(items) >= 2 else 0.7 if items else 0.0)},
    }


def validate_receipt(parsed: dict[str, Any]) -> dict[str, Any]:
    """Assess whether parsed content resembles a receipt without over-rejecting."""
    warnings: list[str] = []
    merchant = parsed.get("merchant")
    date = parsed.get("date")
    total = parsed.get("total")
    items = parsed.get("items") or []
    if not merchant:
        warnings.append("Missing merchant")
    if not date:
        warnings.append("Missing date")
    if total is None or not isinstance(total, (int, float)) or total < 0:
        warnings.append("Missing or invalid total")
    if not items:
        warnings.append("Missing items")
    invalid_items = [item for item in items if item.get("price", -1) < 0 or item.get("quantity", 0) <= 0]
    if invalid_items:
        warnings.append("One or more items have invalid quantity or price")
    evidence = sum(bool(value) for value in (merchant, date, total is not None, items))
    confidence = _bounded(evidence / 4)
    return {"is_receipt": confidence >= 0.5, "confidence": confidence, "warnings": warnings}
