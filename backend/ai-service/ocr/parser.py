"""
Parse raw OCR text from receipts into structured JSON.
"""

import re
from datetime import datetime
from typing import Any

# Map common product keywords to carbon calculator categories
CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "milk": ["milk", "dairy"],
    "beef": ["beef", "steak"],
    "chicken": ["chicken"],
    "pork": ["pork", "bacon"],
    "fish": ["fish", "salmon", "tuna"],
    "cheese": ["cheese"],
    "eggs": ["egg", "eggs"],
    "bread": ["bread", "bun", "roll"],
    "vegetables": ["vegetable", "lettuce", "tomato", "onion", "carrot", "spinach"],
    "fruits": ["fruit", "apple", "banana", "orange", "grape"],
    "coffee": ["coffee"],
    "rice": ["rice"],
    "pasta": ["pasta", "noodle"],
    "water": ["water"],
    "soda": ["soda", "cola", "pepsi", "coke"],
    "beer": ["beer"],
    "wine": ["wine"],
    "phone": ["phone", "iphone", "android"],
    "laptop": ["laptop", "notebook"],
    "clothing": ["shirt", "pants", "dress", "jacket", "shoes"],
    "fuel": ["fuel", "gasoline", "gas", "diesel"],
}

DATE_PATTERNS = [
    r"\b(\d{4})[-/](\d{1,2})[-/](\d{1,2})\b",
    r"\b(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})\b",
    r"\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{2,4})\b",
]

TOTAL_PATTERNS = [
    r"(?:total|amount\s+due|grand\s+total|balance\s+due)[:\s]*\$?\s*(\d+\.\d{2})",
    r"(?:total|amount\s+due|grand\s+total|balance\s+due)[:\s]*\$?\s*(\d+)",
]

ITEM_LINE_PATTERN = re.compile(
    r"^(.+?)\s+(?:x\s*)?(\d+(?:\.\d+)?)\s+\$?\s*(\d+\.\d{2})\s*$",
    re.IGNORECASE,
)
ITEM_SIMPLE_PATTERN = re.compile(
    r"^(.+?)\s+\$?\s*(\d+\.\d{2})\s*$",
    re.IGNORECASE,
)


def infer_item_category(name: str) -> str:
    """Infer carbon category from item name."""
    lower = name.lower()
    for category, keywords in CATEGORY_KEYWORDS.items():
        if any(keyword in lower for keyword in keywords):
            return category
    return "other"


def parse_date(text: str) -> str | None:
    """Extract and normalize receipt date to YYYY-MM-DD."""
    for pattern in DATE_PATTERNS:
        match = re.search(pattern, text, re.IGNORECASE)
        if not match:
            continue
        groups = match.groups()
        try:
            if len(groups) == 3 and groups[1].isalpha():
                parsed = datetime.strptime(
                    f"{groups[0]} {groups[1][:3]} {groups[2]}", "%d %b %Y"
                )
            elif len(groups[0]) == 4:
                parsed = datetime(int(groups[0]), int(groups[1]), int(groups[2]))
            else:
                year = int(groups[2])
                if year < 100:
                    year += 2000
                parsed = datetime(year, int(groups[0]), int(groups[1]))
            return parsed.strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def parse_total(text: str) -> float | None:
    """Extract total amount from receipt text."""
    for pattern in TOTAL_PATTERNS:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            return float(match.group(1))
    return None


def parse_merchant(lines: list[str]) -> str | None:
    """Use the first meaningful line as merchant name."""
    skip_words = {"receipt", "invoice", "welcome", "thank you", "store", "tel", "phone"}
    for line in lines[:8]:
        cleaned = line.strip()
        if len(cleaned) < 2:
            continue
        lower = cleaned.lower()
        if any(word in lower for word in skip_words) and len(cleaned) < 10:
            continue
        if re.match(r"^\d", cleaned):
            continue
        return cleaned
    return None


def parse_items(lines: list[str]) -> list[dict[str, Any]]:
    """Extract purchased items from receipt lines."""
    items: list[dict[str, Any]] = []
    skip_keywords = {"subtotal", "tax", "total", "change", "cash", "card", "balance", "thank"}

    for line in lines:
        cleaned = line.strip()
        if not cleaned or len(cleaned) < 3:
            continue
        lower = cleaned.lower()
        if any(keyword in lower for keyword in skip_keywords):
            continue

        match = ITEM_LINE_PATTERN.match(cleaned)
        if match:
            name, qty, price = match.group(1).strip(), float(match.group(2)), float(match.group(3))
            items.append(
                {
                    "name": name,
                    "quantity": qty,
                    "price": price,
                    "category": infer_item_category(name),
                }
            )
            continue

        match = ITEM_SIMPLE_PATTERN.match(cleaned)
        if match:
            name, price = match.group(1).strip(), float(match.group(2))
            if len(name) < 2:
                continue
            items.append(
                {
                    "name": name,
                    "quantity": 1,
                    "price": price,
                    "category": infer_item_category(name),
                }
            )

    return items


def parse_receipt_text(text: str) -> dict[str, Any]:
    """Convert raw OCR text into structured receipt data."""
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    merchant = parse_merchant(lines)
    date = parse_date(text)
    total = parse_total(text)
    items = parse_items(lines)

    if total is None and items:
        total = round(sum(item["price"] * item["quantity"] for item in items), 2)

    return {
        "merchant": merchant,
        "date": date,
        "total": total,
        "items": items,
        "rawText": text,
    }
