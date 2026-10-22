from ocr.extractor import preprocess_image, validate_image
from ocr.parser import clean_ocr_text, parse_receipt_text
from ocr.quality import assess_field_confidence, assess_ocr_quality, validate_receipt
from PIL import Image
import io


def test_parser_extracts_merchant_date_total_items_and_quantities() -> None:
    result = parse_receipt_text(
        "ABC MART\nMumbai\n23/08/2026\n\nMilk 2 x ₹45.00\nBread 30\nRice 80.50\n"
        "Subtotal 200.50\nGST 0.00\nGRAND TOTAL INR 200.50\n"
    )

    assert result["merchant"] == "ABC MART"
    assert result["date"] == "2026-08-23"
    assert result["total"] == 200.50
    assert [(item["name"], item["quantity"], item["price"]) for item in result["items"]] == [
        ("Milk", 2, 45.0),
        ("Bread", 1, 30.0),
        ("Rice", 1, 80.5),
    ]


def test_parser_supports_currency_and_metadata_filtering() -> None:
    result = parse_receipt_text(
        "SHOP\nInvoice No 123456\nPhone 9876543210\n08/23/2026\n"
        "Milk Rs. 45.00\nBread INR 30.00\nCash 75.00\n"
    )

    assert result["date"] == "2026-08-23"
    assert [item["name"] for item in result["items"]] == ["Milk", "Bread"]
    assert result["total"] == 75.0


def test_cleaning_preserves_lines_and_removes_excess_whitespace() -> None:
    assert clean_ocr_text("ABC   MART\n\nMilk\t 45.00\n") == "ABC MART\nMilk 45.00"


def test_package_weight_label_is_not_treated_as_item_quantity() -> None:
    result = parse_receipt_text(
        "CHEESE STORE\n23/08/2026\nCHEDDAR CHEESE 200G 4.10\nBREAD 30.00\nTOTAL 34.10\n"
    )
    assert [(item["name"], item["quantity"], item["price"]) for item in result["items"]] == [
        ("CHEDDAR CHEESE 200g", 1, 4.1),
        ("BREAD", 1, 30.0),
    ]
    assert result["total"] == 34.1


def test_image_validation_and_preprocessing() -> None:
    image = Image.new("RGB", (100, 50), "white")
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    content = buffer.getvalue()

    validate_image(content, "image/png")
    processed = preprocess_image(image)
    assert processed.mode == "L"
    assert processed.width == 1200

    try:
        validate_image(b"not an image", "image/png")
    except Exception as error:
        assert getattr(error, "code") == "CORRUPT_IMAGE"
    else:
        raise AssertionError("corrupt image should fail validation")


def test_high_quality_receipt_has_bounded_confidence() -> None:
    text = "ABC MART\n23/08/2026\nMilk 45.00\nBread 30.00\nTOTAL 75.00"
    parsed = parse_receipt_text(text)
    quality = assess_ocr_quality(text, parsed)
    validation = validate_receipt(parsed)

    assert quality["level"] == "high"
    assert validation["is_receipt"] is True
    assert 0 <= quality["score"] <= 1
    assert 0 <= validation["confidence"] <= 1
    assert all(0 <= field["confidence"] <= 1 for field in assess_field_confidence(text, parsed).values())


def test_low_empty_and_malformed_ocr_return_warnings_without_crashing() -> None:
    for text in ["", "noise ###", "GSTIN ???"]:
        parsed = parse_receipt_text(text)
        quality = assess_ocr_quality(text, parsed)
        validation = validate_receipt(parsed)
        assert quality["level"] == "low"
        assert quality["warnings"]
        assert validation["is_receipt"] is False
        assert 0 <= validation["confidence"] <= 1
