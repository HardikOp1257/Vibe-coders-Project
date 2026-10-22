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
- Carbon score calculation and environmental impact equivalencies
- Sustainable shopping recommendations
- Curated and personalized eco-tips
- AI Assistant chatbot for natural language carbon footprint queries

## API Endpoints

- **Auth**:
  - `POST /api/auth/register` - Register user
  - `POST /api/auth/login` - Login user
- **Receipts**:
  - `POST /api/receipts/upload` - Upload receipt image (OCR + carbon calc)
  - `POST /api/receipts` - Create manual receipt
  - `GET /api/receipts` - Paginated user receipts
  - `GET /api/receipts/:id` - Get receipt details
  - `PUT /api/receipts/:id` - Update receipt
  - `DELETE /api/receipts/:id` - Delete receipt
- **Dashboard & Impact**:
  - `GET /api/dashboard/summary` - Key dashboard metrics
  - `GET /api/dashboard/monthly` - Monthly breakdown
  - `GET /api/dashboard/categories` - Category breakdown
  - `GET /api/impact` (or `/api/dashboard/impact`) - Environmental impact summary & equivalencies
  - `GET /api/impact/score` - Deterministic 0-100 carbon score
- **Recommendations**:
  - `GET /api/recommendations` (or `/api/dashboard/recommendations`) - Sustainable product alternatives
- **Eco-Tips**:
  - `GET /api/eco-tips` - All tips (optional `?category=` filter)
  - `GET /api/eco-tips/daily` - Featured daily tip
  - `GET /api/eco-tips/categories` - Available tip categories
  - `GET /api/eco-tips/personalized` - User history-based personalized tips (protected)
- **AI Assistant**:
  - `POST /api/assistant/chat` - Natural language carbon chatbot queries (protected)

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


