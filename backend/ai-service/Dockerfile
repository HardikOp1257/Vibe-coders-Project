FROM python:3.11-slim

WORKDIR /app

# Install Tesseract OCR engine
RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

ENV OCR_PORT=8000
ENV OCR_MOCK_MODE=false

CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${OCR_PORT}"]
