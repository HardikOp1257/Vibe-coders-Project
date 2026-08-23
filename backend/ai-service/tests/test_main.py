from fastapi.testclient import TestClient

from main import app


client = TestClient(app)


def test_health_returns_healthy_service_response() -> None:
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "success": True,
        "message": "OCR service is running",
    }


def test_missing_image_returns_validation_error() -> None:
    response = client.post("/ocr/extract")

    assert response.status_code == 422
    detail = response.json()["detail"]
    assert isinstance(detail, list)
    assert detail[0]["type"] == "missing"
    assert detail[0]["loc"] == ["body", "image"]
