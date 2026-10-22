from ocr.analytics import build_analytics, detect_currency
from ocr.parser import parse_receipt_text


def test_complete_receipt_analytics() -> None:
    text = "ABC MART\n23/08/2026\nMilk 2 x ₹45.00\nBread 30.00\nTOTAL ₹120.00"
    parsed = parse_receipt_text(text)
    analytics = build_analytics(text, parsed)

    assert analytics["itemCount"] == 2
    assert analytics["quantityTotal"] == 3
    assert analytics["currency"] == "INR"
    assert analytics["parsedReceiptTotal"] == 120
    assert analytics["totalDetected"] is True
    assert analytics["extractionSuccess"] is True
    assert analytics["qualityLevel"] == "high"


def test_missing_fields_are_reported_without_crashing() -> None:
    parsed = {"merchant": None, "date": None, "total": None, "items": [], "rawText": ""}
    analytics = build_analytics("", parsed)

    assert analytics["itemCount"] == 0
    assert analytics["quantityTotal"] == 0
    assert analytics["receiptCompleteness"] == 0
    assert analytics["totalDetected"] is False
    assert analytics["extractionSuccess"] is False
    assert analytics["validationWarnings"]
    assert analytics["qualityLevel"] == "low"


def test_currency_detection_is_deterministic() -> None:
    assert detect_currency("Total Rs. 10") == "INR"
    assert detect_currency("Total INR 10") == "INR"
    assert detect_currency("Total $10") == "USD"
    assert detect_currency("Total 10") is None