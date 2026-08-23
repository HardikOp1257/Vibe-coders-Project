# ORC Carbon Footprint Tracker

Backend for a personal carbon footprint tracker that extracts receipt items with OCR, matches products to configurable carbon factors, and exposes receipt and dashboard APIs.

## Architecture

```text
Frontend/client
		|
Node.js + Express API ---- MongoDB
		|
FastAPI OCR service
		|
Tesseract OCR
```

## Features

- JWT authentication and user-specific data isolation
- Receipt image upload and OCR extraction
- Product normalization and matching
- Configurable carbon-factor lookup and calculation
- Receipt history and receipt details
- Dashboard summary, monthly, and category statistics

Dashboard endpoints are authenticated and available at `/api/dashboard/summary`, `/api/dashboard/monthly`, and `/api/dashboard/categories`. Receipt history and details are available at `/api/receipts` and `/api/receipts/:id`.

## Local Setup

1. Install Node.js 20 or newer, Python 3.11 or newer, and Tesseract OCR.
2. Copy `backend/server/.env.example` to `backend/server/.env` and set `MONGO_URI` and `JWT_SECRET`.
3. Install backend dependencies:

	```powershell
	cd backend/server
	npm install
	```

4. Install AI-service dependencies:

	```powershell
	cd ../ai-service
	python -m pip install -r requirements.txt
	```

5. Start MongoDB locally.
6. Start the AI service on port `8000`:

	```powershell
	cd backend/ai-service
	python -m uvicorn main:app --host 0.0.0.0 --port 8000
	```

	On Windows, set `TESSERACT_CMD` if Tesseract is not on PATH, for example `C:\Program Files\Tesseract-OCR\tesseract.exe`.

7. Start the API on port `5000`:

	```powershell
	cd backend/server
	npm run dev
	```

Health endpoints:

- Backend: `GET http://localhost:5000/api/health`
- AI service: `GET http://localhost:8000/health`

## Docker

The root Compose file runs MongoDB, the Node/Express backend, and the FastAPI OCR service. It publishes the API on host port `5000` by default; set `BACKEND_HOST_PORT` when that port is already in use. The OCR service and MongoDB are available only inside the Compose network.

```powershell
docker compose config
docker compose up -d --build
docker compose ps
docker compose logs
```

For example, use `BACKEND_HOST_PORT=5001` in PowerShell when port `5000` is occupied.

Set `JWT_SECRET` in the shell or an environment file before production deployment. The Compose fallback is intended only for local development.

## Testing

```powershell
cd backend/ai-service
python -m pytest -q
python -m compileall -q .

cd backend/server
npm run build
npm run test:unit
node test-day4.mjs
node test-day10.mjs
```

The integration harness uses MongoDB Memory Server and its OCR fallback when a real OCR service is unavailable. For real OCR verification, run the AI service with `OCR_MOCK_MODE=false` and confirm that Tesseract is available.


