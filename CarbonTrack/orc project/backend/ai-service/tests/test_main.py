import io

from fastapi.testclient import TestClient
from PIL import Image

from main import app


client = TestClient(app)


def test_health_returns_healthy_service_response() -> None:
    response = client.get("/health")

    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["message"] == "OCR service is running"
    # The health contract must report OCR readiness honestly: the ocr block
    # always exists and distinguishes mock mode from a real Tesseract engine.
    assert "ocr" in body
    assert body["ocr"]["ready"] is True
    assert "mockMode" in body["ocr"]
    assert "tesseractAvailable" in body["ocr"]
    assert "engine" in body["ocr"]
    assert body["ocr"]["engine"] in {"mock", "tesseract", "unavailable"}


def test_missing_image_returns_validation_error() -> None:
    response = client.post("/ocr/extract")

    assert response.status_code == 422
    detail = response.json()["detail"]
    assert isinstance(detail, list)
    assert detail[0]["type"] == "missing"
    assert detail[0]["loc"] == ["body", "image"]


def test_invalid_image_returns_structured_error() -> None:
    response = client.post(
        "/ocr/extract",
        files={"image": ("receipt.png", b"not an image", "image/png")},
    )

    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "CORRUPT_IMAGE"


def test_mock_image_extraction_returns_existing_contract(monkeypatch) -> None:
    from ocr import extractor

    monkeypatch.setattr(extractor, "MOCK_MODE", True)
    image = Image.new("RGB", (10, 10), "white")
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")

    response = client.post(
        "/ocr/extract",
        files={"image": ("receipt.png", buffer.getvalue(), "image/png")},
    )

    assert response.status_code == 200
    data = response.json()["data"]
    assert data["items"][0]["name"] == "Milk"
    assert data["analytics"]["itemCount"] == 1
    assert data["analytics"]["quantityTotal"] == 2
    assert data["analytics"]["extractionSuccess"] is True


def test_oversized_image_returns_structured_error(monkeypatch) -> None:
    from ocr import extractor

    monkeypatch.setattr(extractor, "MAX_FILE_SIZE", 1)
    response = client.post(
        "/ocr/extract",
        files={"image": ("receipt.png", b"12", "image/png")},
    )

    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "FILE_TOO_LARGE"


def test_empty_ocr_output_returns_extraction_error(monkeypatch) -> None:
    from ocr import extractor

    monkeypatch.setattr(extractor, "MOCK_MODE", False)
    monkeypatch.setattr(extractor, "preprocess_image", lambda image: image)

    class FakeTesseract:
        class pytesseract:
            tesseract_cmd = "tesseract"

        @staticmethod
        def image_to_string(_image):
            return ""

    monkeypatch.setitem(__import__("sys").modules, "pytesseract", FakeTesseract)
    image = Image.new("RGB", (10, 10), "white")
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    response = client.post(
        "/ocr/extract",
        files={"image": ("receipt.png", buffer.getvalue(), "image/png")},
    )

    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "OCR_NO_TEXT"
