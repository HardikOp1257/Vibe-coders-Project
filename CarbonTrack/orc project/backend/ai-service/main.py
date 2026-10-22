"""
CarbonTrack OCR Service
FastAPI microservice for receipt image OCR extraction.
"""

import os
import shutil
from datetime import datetime
from typing import Dict, Any

from fastapi import FastAPI, File, UploadFile, HTTPException, Request
from fastapi.responses import JSONResponse

from ocr.extractor import (
    OcrExtractionError,
    OcrValidationError,
    extract_receipt_data,
)

app = FastAPI(
    title="CarbonTrack OCR Service",
    description="Extracts structured receipt data from receipt images",
    version="1.0.0",
)

PORT = int(os.getenv("OCR_PORT", "8000"))
MAX_FILE_SIZE = int(os.getenv("OCR_MAX_FILE_SIZE", str(5 * 1024 * 1024)))


def check_tesseract_available() -> bool:
    """Check if tesseract-ocr is installed and available."""
    if os.getenv("OCR_MOCK_MODE", "false").lower() == "true":
        return True
    return tesseract_present()


def tesseract_present() -> bool:
    """Check whether a real Tesseract binary is installed (no mock mode)."""
    tesseract_cmd = os.getenv("TESSERACT_CMD")
    if tesseract_cmd and (shutil.which(tesseract_cmd) or os.path.isfile(tesseract_cmd)):
        return True
    for win_path in [
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
    ]:
        if os.path.isfile(win_path):
            return True
    return shutil.which("tesseract") is not None


def get_tesseract_version() -> str | None:
    """Get installed tesseract version."""
    import subprocess
    try:
        result = subprocess.run(["tesseract", "--version"], capture_output=True, text=True, timeout=5)
        return result.stdout.split('\n')[0] if result.returncode == 0 else None
    except Exception:
        return None


@app.middleware("http")
async def limit_upload_size(request: Request, call_next):
    """Middleware to enforce request size limits on OCR endpoints."""
    if request.method == "POST" and "/ocr" in request.url.path:
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > MAX_FILE_SIZE:
            return JSONResponse(
                status_code=413,
                content={
                    "code": "FILE_TOO_LARGE",
                    "message": f"File exceeds maximum size of {MAX_FILE_SIZE} bytes"
                }
            )
    return await call_next(request)


@app.get("/")
async def root() -> Dict[str, Any]:
    """Root endpoint with service information and links."""
    return {
        "success": True,
        "service": "CarbonTrack OCR Service",
        "message": "OCR service is running",
        "documentation": "/docs",
        "health": "/health",
        "version": "1.0.0",
    }


@app.get("/health")
async def health() -> Dict[str, Any]:
    """Health check endpoint with service status and dependencies."""
    tesseract_available = tesseract_present()
    mock_mode = os.getenv("OCR_MOCK_MODE", "false").lower() == "true"
    return {
        "success": True,
        "message": "OCR service is running",
        "ocr": {
            "ready": mock_mode or tesseract_available,
            "mockMode": mock_mode,
            "tesseractAvailable": tesseract_available,
            "engine": "mock" if mock_mode else ("tesseract" if tesseract_available else "unavailable"),
            "tesseractVersion": get_tesseract_version() if tesseract_available else None,
        },
    }


@app.post("/ocr/extract")
async def ocr_extract(image: UploadFile = File(...)):
    """
    Extract structured receipt data from an uploaded image.
    Accepts JPG/JPEG/PNG images via multipart/form-data.
    """
    if not image or not image.filename:
        raise HTTPException(status_code=400, detail={"code": "NO_IMAGE", "message": "No image uploaded"})

    content = await image.read()
    content_type = image.content_type

    try:
        data = extract_receipt_data(content, content_type)
        return JSONResponse(
            status_code=200,
            content={
                "success": True,
                "message": "Receipt extracted successfully",
                "data": data,
            },
        )
    except OcrValidationError as exc:
        raise HTTPException(
            status_code=400,
            detail={"code": exc.code, "message": str(exc)},
        ) from exc
    except OcrExtractionError as exc:
        raise HTTPException(
            status_code=422,
            detail={"code": exc.code, "message": str(exc)},
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail={"code": "OCR_FAILED", "message": "OCR processing failed"},
        ) from exc


if __name__ == "__main__":
    import uvicorn

    # Validate tesseract at startup
    if not check_tesseract_available():
        raise RuntimeError("FATAL: tesseract-ocr is not installed. Install with: apt-get install tesseract-ocr")

    # Run without reload in any environment (reload is for development, handled by Dockerfile)
    uvicorn.run("main:app", host="0.0.0.0", port=PORT)

