"""
CarbonTrack OCR Service
FastAPI microservice for receipt image OCR extraction.
"""

import os

from fastapi import FastAPI, File, UploadFile, HTTPException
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


@app.get("/health")
async def health():
    """Health check endpoint."""
    return {"success": True, "message": "OCR service is running"}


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

    uvicorn.run("main:app", host="0.0.0.0", port=PORT, reload=True)
