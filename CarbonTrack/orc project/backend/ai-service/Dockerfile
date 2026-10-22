FROM python:3.11-slim

WORKDIR /app

# Install Tesseract OCR engine with verification
RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    && tesseract --version \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

ENV OCR_PORT=8000
ENV OCR_MOCK_MODE=false
ENV OCR_MAX_FILE_SIZE=5242880

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD python -c "import requests; requests.get('http://localhost:8000/health')" || exit 1

CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${OCR_PORT}"]
