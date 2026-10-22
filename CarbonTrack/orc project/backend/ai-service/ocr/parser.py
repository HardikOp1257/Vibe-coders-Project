"""Deterministic receipt text cleaning and parsing."""
from __future__ import annotations

import re
from datetime import datetime
from typing import Any

CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "milk": ["milk", "dairy"], "beef": ["beef", "steak"], "chicken": ["chicken"],
    "pork": ["pork", "bacon"], "fish": ["fish", "salmon", "tuna"], "cheese": ["cheese"],
    "eggs": ["egg", "eggs"], "bread": ["bread", "bun", "roll"],
    "vegetables": ["vegetable", "lettuce", "tomato", "onion", "carrot", "spinach"],
    "fruits": ["fruit", "apple", "banana", "orange", "grape"], "coffee": ["coffee"],
    "rice": ["rice"], "pasta": ["pasta", "noodle"], "water": ["water"],
    "soda": ["soda", "cola", "pepsi", "coke"], "beer": ["beer"], "wine": ["wine"],
    "phone": ["phone", "iphone", "android"], "laptop": ["laptop", "notebook"],
    "clothing": ["shirt", "pants", "dress", "jacket", "shoes"],
    "fuel": ["fuel", "gasoline", "gas", "diesel"],
}

DATE_PATTERN = re.compile(
    r"\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b|"
    r"\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b|"
    r"\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{2,4})\b",
    re.IGNORECASE,
)
CURRENCY = r"(?:₹|rs\.?|inr|\$)?\s*"
AMOUNT = rf"{CURRENCY}(\d{{1,3}}(?:,\d{{3}})*(?:\.\d{{1,2}})?|\d+(?:\.\d{{1,2}})?)"
TOTAL_PATTERN = re.compile(
    rf"\b(?:grand\s+total|total\s+amount|amount\s+due|net\s+total|balance\s+due|total)\b[:\s]*{AMOUNT}",
    re.IGNORECASE,
)
ITEM_LINE_PATTERN = re.compile(
    rf"^(.+?)\s+(?:x\s*)?(\d+(?:\.\d+)?)\s*(kg|kgs|g|l|ltr|ml|pcs?)?\s+{AMOUNT}\s*$",
    re.IGNORECASE,
)
ITEM_QUANTITY_X_PATTERN = re.compile(rf"^(.+?)\s+(\d+(?:\.\d+)?)\s*x\s+{AMOUNT}\s*$", re.IGNORECASE)
ITEM_PREFIX_QUANTITY_PATTERN = re.compile(rf"^(\d+(?:\.\d+)?)\s+(.+?)\s+{AMOUNT}\s*$", re.IGNORECASE)
ITEM_SIMPLE_PATTERN = re.compile(rf"^(.+?)\s+{AMOUNT}\s*$", re.IGNORECASE)
IGNORED_LINE_PATTERN = re.compile(
    r"\b(?:subtotal|sub\s*total|tax|gst|cgst|sgst|vat|discount|change|cash|card|upi|balance|total|invoice|receipt|phone|tel|mobile|address|customer|cashier|register|thank|gstin)\b",
    re.IGNORECASE,
)


def clean_ocr_text(text: str) -> str:
    """Normalize horizontal whitespace while preserving meaningful lines and symbols."""
    return "\n".join(re.sub(r"[ \t]+", " ", line).strip() for line in text.splitlines() if line.strip())


def infer_item_category(name: str) -> str:
    lower = name.lower()
    for category, keywords in CATEGORY_KEYWORDS.items():
        if any(keyword in lower for keyword in keywords):
            return category
    return "other"


def parse_date(text: str) -> str | None:
    match = DATE_PATTERN.search(text)
    if not match:
        return None
    groups = match.groups()
    try:
        if groups[0]:
            parsed = datetime(int(groups[0]), int(groups[1]), int(groups[2]))
        elif groups[3]:
            first, second, year = int(groups[3]), int(groups[4]), int(groups[5])
            year += 2000 if year < 100 else 0
            month, day = (first, second) if first <= 12 < second else (second, first)
            parsed = datetime(year, month, day)
        else:
            parsed = datetime.strptime(f"{groups[6]} {groups[7][:3]} {groups[8]}", "%d %b %Y")
        return parsed.strftime("%Y-%m-%d")
    except (TypeError, ValueError):
        return None


def parse_total(text: str) -> float | None:
    match = TOTAL_PATTERN.search(text)
    return float(match.group(1).replace(",", "")) if match else None


def parse_merchant(lines: list[str]) -> str | None:
    skip_words = {"receipt", "invoice", "welcome", "thank you", "tel", "phone", "gstin", "address"}
    for line in lines[:8]:
        cleaned = line.strip()
        if len(cleaned) < 2 or any(word in cleaned.lower() for word in skip_words) or re.match(r"^\d", cleaned):
            continue
        if DATE_PATTERN.search(cleaned) or re.search(r"\d{7,}", cleaned):
            continue
        return cleaned
    return None


def parse_items(lines: list[str]) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    for line in lines:
        cleaned = line.strip()
        if len(cleaned) < 3 or IGNORED_LINE_PATTERN.search(cleaned) or DATE_PATTERN.search(cleaned):
            continue

        match = ITEM_QUANTITY_X_PATTERN.match(cleaned)
        if match:
            name, quantity, amount = match.group(1).strip(), float(match.group(2)), match.group(3)
        else:
            match = ITEM_LINE_PATTERN.match(cleaned)
            if match:
                name = match.group(1).strip()
                quantity = float(match.group(2))
                unit = match.group(3) or ''
                amount = match.group(4) or match.group(5)
                # "200G" / "500ML" is a package weight/volume label, not an item count
                if unit.lower() in ('g', 'ml') and quantity >= 100:
                    name = f"{name} {int(quantity)}{unit.lower()}".strip()
                    quantity = 1
            else:
                match = ITEM_PREFIX_QUANTITY_PATTERN.match(cleaned)
                if match:
                    quantity, name, amount = float(match.group(1)), match.group(2).strip(), match.group(3)
                else:
                    match = ITEM_SIMPLE_PATTERN.match(cleaned)
                    if not match:
                        continue
                    name, quantity, amount = match.group(1).strip(), 1, match.group(2)

        if len(name) < 2 or re.search(r"\b(?:invoice|gstin|phone|tel)\b", name, re.IGNORECASE):
            continue
        items.append({"name": name, "quantity": quantity, "price": float(amount.replace(",", "")), "category": infer_item_category(name)})
    return items


def parse_receipt_text(text: str) -> dict[str, Any]:
    """Convert OCR text into the existing structured receipt response data."""
    cleaned_text = clean_ocr_text(text)
    lines = cleaned_text.splitlines()
    items = parse_items(lines)
    total = parse_total(cleaned_text)
    if total is None and items:
        total = round(sum(item["price"] * item["quantity"] for item in items), 2)
    return {"merchant": parse_merchant(lines), "date": parse_date(cleaned_text), "total": total, "items": items, "rawText": cleaned_text}
