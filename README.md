# 🌱 CarbonTrack

### ♻️ Receipt-Based Carbon Footprint Estimation & Sustainability Tracker

**CarbonTrack** is a full-stack web application designed to help users understand the estimated environmental impact of their purchases. By uploading a receipt or entering purchase details manually, users can calculate estimated carbon emissions, track their recorded footprint, explore sustainable alternatives, and discover practical ways to reduce their environmental impact.

The project combines **React, Node.js, Express, MongoDB, Python, FastAPI, and Tesseract OCR** into one integrated application.

> [!IMPORTANT]
> CarbonTrack calculates estimates based on recorded receipts, product matching, and configured emission factors. It does not measure a person's complete lifetime carbon footprint. The current default emission factors include illustrative values and should not be presented as independently verified carbon accounting.

---

## 🏆 Project Recognition

CarbonTrack achieved the following recognition during its project showcase:

- 🥉 **3rd position among 9 participating teams.**
- 🎓 **Selected for the SPP program.**
- 🌟 Received appreciation from an external judge for its idea and features.
- 💡 The judge recommended exploring patent protection and suggested that continued development under appropriate guidance could create an opportunity for future public deployment.

The patent suggestion is a recommendation for further assessment; no patent filing or grant is claimed.

---

## 📌 Table of Contents

1. [✨ Key Features](#-key-features)
2. [🛠️ Technology Stack](#️-technology-stack)
3. [🏗️ System Architecture](#️-system-architecture)
4. [🔄 Application Workflow](#-application-workflow)
5. [📂 Project Structure](#-project-structure)
6. [🔌 API Overview](#-api-overview)
7. [💻 Prerequisites](#-prerequisites)
8. [⚙️ Local Installation and Setup](#️-local-installation-and-setup)
9. [🌐 Temporary Public Showcase](#-temporary-public-showcase)
10. [🧪 Testing](#-testing)
11. [⚠️ Limitations and Important Notes](#️-limitations-and-important-notes)
12. [🔐 Security and Data Handling](#-security-and-data-handling)
13. [🚀 Future Development](#-future-development)

---

## ✨ Key Features

| Feature | Description |
|---|---|
| 🔐 **Authentication** | User registration, login, JWT-based authentication, and protected application features. |
| 🧪 **Demo Mode** | Explore the application using a dedicated demo account and sample records. |
| 📸 **Receipt Upload** | Upload supported receipt images for text extraction and carbon estimation. |
| ✍️ **Manual Entry** | Enter receipt and purchase information manually. |
| 🔍 **OCR Processing** | Extract printed receipt text using Python, FastAPI, and the Tesseract OCR engine. |
| 🌍 **Carbon Calculation** | Estimate item-level and receipt-level emissions using available carbon factors. |
| 📜 **Receipt History** | View saved receipts and use supported search, filtering, sorting, pagination, editing, and deletion features. |
| 📊 **Dashboard** | Review recorded emissions, summary metrics, monthly trends, and category breakdowns. |
| 📈 **Analytics** | Explore historical emissions, category comparisons, carbon scores, and environmental-impact estimates. |
| 👤 **Profile** | Access account information, supported profile settings, password management, and personal carbon statistics. |
| 🌿 **Eco-Tips** | Discover practical sustainability suggestions and supported tip-related interactions. |
| 🔄 **Recommendations & Swaps** | Explore sustainable alternatives and track supported carbon-reduction actions. |
| 🤖 **Carbon Assistant** | Ask supported carbon-footprint questions through the existing rule-based assistant. |
| 🗄️ **Persistent Storage** | Store user accounts and receipt records through MongoDB and Mongoose. |
| 📱 **Responsive Access** | Use the website through supported desktop and mobile browser layouts. |
| 🌐 **Temporary Public Showcase** | Optionally expose a locally hosted showcase through a temporary Cloudflare Quick Tunnel URL. |

> **Note:** Feature availability depends on the current code, configuration, and status of the local services. Use the setup and testing instructions below to verify the specific version being run.

---

## 🛠️ Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| 🎨 Frontend | React | User interface and component-based application structure |
| 🟦 Language | TypeScript | Typed application logic and API contracts |
| ⚡ Frontend tooling | Vite | Development server and production builds |
| 🎨 Styling | Tailwind CSS | Layout, styling, and responsive design |
| 🖥️ Backend | Node.js and Express | API routes, authentication, validation, and business logic |
| 🐍 OCR service | Python and FastAPI | Receipt-image processing and extraction API |
| 🔎 OCR engine | Tesseract OCR | Recognition of printed text in receipt images |
| 🖼️ Image processing | Pillow | Image preparation and processing |
| 📦 OCR integration | pytesseract | Python interface for invoking the Tesseract executable |
| 🗄️ Database | MongoDB | Persistent storage for application records |
| 🔗 Database integration | Mongoose | MongoDB schemas, models, and queries |
| 🔑 Authentication | JWT and bcrypt | Session-token verification and password hashing |
| 🌐 Temporary external access | Cloudflare Quick Tunnel | Temporary HTTPS access to a locally hosted showcase |

---

## 🏗️ System Architecture

CarbonTrack uses a multi-service architecture in which each component has a specific responsibility.

```mermaid
flowchart TD
    U["👤 User: Desktop or Mobile Browser"]
    FE["🎨 React + TypeScript Frontend"]
    API["🖥️ Express + TypeScript API"]
    AUTH["🔐 Authentication and Authorization"]
    OCR["🐍 Python FastAPI OCR Service"]
    IMG["🖼️ Pillow Image Processing"]
    TES["🔎 Tesseract OCR Engine"]
    PARSE["📄 Receipt Parsing and Validation"]
    MATCH["🌱 Product Matching and Carbon Factors"]
    CALC["🧮 CO₂e Calculation"]
    DB[("🗄️ MongoDB Database")]
    TUNNEL["🌐 Optional Cloudflare Quick Tunnel"]

    U --> FE
    TUNNEL -. "Temporary HTTPS access" .-> FE
    FE -->|"API requests"| API
    API --> AUTH
    API -->|"Receipt image"| OCR
    OCR --> IMG
    IMG --> TES
    TES --> PARSE
    PARSE --> API
    API --> MATCH
    MATCH --> CALC
    CALC --> DB
    API <--> DB
    API -->|"JSON responses"| FE
    FE -->|"Updated interface"| U
```

### 🧩 Component Responsibilities

- **Frontend:** Displays the interface, handles user interactions, and communicates with the backend through the API client.
- **Express backend:** Processes requests, verifies authentication, validates information, performs business logic, and coordinates database and OCR operations.
- **OCR service:** Receives receipt images, invokes text recognition, and attempts to extract structured receipt information.
- **Tesseract OCR:** Recognizes printed text from the processed receipt image.
- **Product-matching service:** Matches extracted product names against the configured product and carbon-factor catalogue.
- **Carbon service:** Calculates estimated emissions using available factors and compatible quantities and units.
- **MongoDB:** Stores user accounts, receipt information, itemized records, and supported account preferences.
- **Cloudflare Quick Tunnel:** Provides temporary public HTTPS access to the locally hosted website when explicitly started.

---

## 🔄 Application Workflow

### 1. 🔐 User Access

The user opens the website and chooses the intended entry method.

- **Demo Mode:** Uses the dedicated demo account and sample data.
- **Independent Account:** Uses registration or login to access the user's own information.

Protected application features should only become available after the authentication state has been established.

### 2. 📸 Receipt Upload or Manual Entry

The user uploads a supported receipt image or enters purchase information manually.

The frontend sends the information to the Express backend through the existing API client.

### 3. 🔎 OCR and Text Extraction

For image-based receipts:

1. Express forwards the image to the Python OCR service.
2. FastAPI receives and processes the image.
3. Pillow prepares the image when required.
4. Tesseract OCR recognizes printed text.
5. Receipt parsing logic attempts to identify merchant details, dates, products, quantities, and totals.

OCR results may be incomplete or inaccurate, particularly with blurry images or unfamiliar receipt layouts.

### 4. 🧮 Product Matching and Carbon Estimation

The backend validates available receipt fields, matches items against the configured carbon-factor catalogue, and calculates estimated emissions.

Calculations depend on:

- Recognized product names.
- Available emission factors.
- Quantity and unit compatibility.
- The assumptions associated with each factor.

If the available information is insufficient, the result should be treated as uncertain or require review rather than being presented as a verified measurement.

### 5. 🗄️ Database Persistence

The backend saves the receipt and its calculated results in MongoDB when processing succeeds.

Persistent storage is important because the same records must be available when the user returns to History, Dashboard, Analytics, or Profile.

### 6. 📊 Display and Tracking

The frontend presents the resulting information through the appropriate sections:

- **Dashboard:** Recorded emissions and summary metrics.
- **History:** Saved receipts and their details.
- **Analytics:** Trends and category-wise comparisons.
- **Profile:** Account information and personal footprint statistics.
- **Recommendations:** Sustainable alternatives and supported reduction actions.
- **Eco-Tips:** General or relevant sustainability guidance.
- **Assistant:** Responses to supported carbon-footprint questions.

### 🔁 Complete Data Flow

```mermaid
flowchart TD
    A["👤 Login or Enter Demo Mode"]
    B["📸 Upload Receipt or Enter Manually"]
    C["✅ Validate Input"]
    D["🔎 OCR Text Extraction"]
    E["📄 Parse and Review Receipt Details"]
    F["🌱 Match Products to Available Factors"]
    G["🧮 Calculate Estimated CO₂e"]
    H[("🗄️ Save Receipt in MongoDB")]
    I["📜 Show Receipt in History"]
    J["📊 Refresh Dashboard and Analytics"]
    K["👤 Refresh Profile Statistics"]

    A --> B --> C
    C -->|"Image receipt"| D
    C -->|"Manual entry"| E
    D --> E --> F --> G --> H
    H --> I
    H --> J
    H --> K
```

---

## 📂 Project Structure

```text
CarbonTrack/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── DashboardTab.tsx
│   │   │   ├── UploadTab.tsx
│   │   │   ├── HistoryTab.tsx
│   │   │   ├── AnalyticsTab.tsx
│   │   │   ├── ProfileTab.tsx
│   │   │   ├── EcoTipsTab.tsx
│   │   │   ├── RecommendationsTab.tsx
│   │   │   ├── AssistantTab.tsx
│   │   │   └── ...
│   │   ├── context/
│   │   │   └── AuthContext.tsx
│   │   ├── services/
│   │   │   └── api.ts
│   │   ├── utils/
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
│
├── backend/
│   ├── server/
│   │   ├── src/
│   │   │   ├── routes/
│   │   │   ├── controllers/
│   │   │   ├── services/
│   │   │   ├── models/
│   │   │   ├── middleware/
│   │   │   ├── config/
│   │   │   ├── app.ts
│   │   │   └── server.ts
│   │   ├── test/
│   │   └── package.json
│   │
│   └── ai-service/
│       ├── main.py
│       ├── ocr/
│       ├── tests/
│       └── requirements.txt
│
├── seed-demo.mjs
├── start-showcase.ps1
├── stop-showcase.ps1
└── README.md
```

> **Structure note:** The tree above illustrates the main intended application organization. Individual filenames can differ between project versions; use the actual source tree as the definitive reference.

---

## 🔌 API Overview

The Express backend normally listens on port **5000**, while the Python OCR service normally listens on port **8000**. Confirm the actual configuration before running the application.

| Category | Endpoint | Purpose |
|---|---|---|
| ❤️ Health | `GET /api/health` | Check API and database status |
| 🔐 Authentication | `POST /api/auth/register` | Register a user |
| 🔑 Authentication | `POST /api/auth/login` | Authenticate a user |
| 🧪 Demo | `POST /api/demo/login` | Enter the dedicated demo account |
| 🧪 Demo | `POST /api/demo/reset` | Reset supported demo data, subject to authorization |
| 👤 Profile | `GET /api/users/me` | Retrieve the current user's profile |
| 👤 Profile | `PUT /api/users/me` | Update supported profile information |
| 🔒 Password | `POST /api/users/change-password` | Change password through the existing authentication flow |
| 📸 Receipts | `POST /api/receipts/upload` | Upload and process a receipt image |
| ✍️ Receipts | `POST /api/receipts` | Create a receipt manually |
| 📜 Receipts | `GET /api/receipts` | List receipts |
| 🔍 Receipts | `GET /api/receipts/:id` | Retrieve a receipt |
| ✏️ Receipts | `PUT /api/receipts/:id` | Update a receipt |
| 🗑️ Receipts | `DELETE /api/receipts/:id` | Delete a receipt |
| 📊 Dashboard | `GET /api/dashboard/summary` | Retrieve dashboard summary |
| 📈 Dashboard | `GET /api/dashboard/monthly` | Retrieve monthly statistics |
| 📊 Dashboard | `GET /api/dashboard/categories` | Retrieve category breakdowns |
| 🌍 Impact | `GET /api/impact` | Retrieve environmental-impact summary |
| 🌿 Recommendations | `GET /api/recommendations` | Retrieve sustainability recommendations |
| 🍃 Eco-Tips | `GET /api/eco-tips` | Retrieve the tip catalogue |
| 🍃 Eco-Tips | `GET /api/eco-tips/daily` | Retrieve the daily tip |
| 🤖 Assistant | `POST /api/assistant/chat` | Send a question to the rule-based assistant |
| ⭐ Preferences | `GET /api/preferences` | Retrieve supported user preferences |
| ⭐ Preferences | `PUT /api/preferences/swaps/:id` | Update a supported swap preference |
| ⭐ Preferences | `PUT /api/preferences/eco-tips/:id` | Update a supported eco-tip preference |
| 🔎 OCR service | `GET /health` | Check OCR service health |

Additional statistics, impact, tip, and OCR routes may exist. Check the backend route files for exact methods, authentication requirements, request bodies and response schemas.

**Security note:** Protected routes must validate authentication and ownership server-side. The database must not be exposed through unrestricted public endpoints.

---

## 💻 Prerequisites

Install or verify the following before running CarbonTrack locally.

| Requirement | Purpose |
|---|---|
| 🟢 **Node.js 20 or newer** | Runs the frontend tooling and Express backend |
| 📦 **npm** | Installs JavaScript dependencies |
| 🐍 **Python 3.10 or compatible version** | Runs the OCR service |
| 🔎 **Tesseract OCR executable** | Performs actual receipt text recognition |
| 🗄️ **MongoDB Community Server** | Stores persistent user and receipt records |
| 🧰 **Git** | Version control and repository management |
| 🌐 **cloudflared (optional)** | Creates a temporary public showcase URL |

### 🔎 Installing and verifying Tesseract on Windows

Tesseract OCR is a system executable. Installing `pytesseract` alone does not install the OCR engine.

Verify that Tesseract is available in a new terminal:

```powershell
tesseract --version
```

If it is not on `PATH`, configure the OCR service to use the actual executable location through `TESSERACT_CMD`, for example:

```text
C:\Program Files\Tesseract-OCR\tesseract.exe
```

Use the path that actually exists on your computer.

---

## ⚙️ Local Installation and Setup

Run each service in a separate terminal during ordinary development. The commands below assume the terminal is opened at the CarbonTrack repository root.

### 1️⃣ Configure the backend

Create `backend/server/.env` by copying `backend/server/.env.example`. Configure the required values for your local environment.

Example configuration:

```dotenv
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
MONGO_URI=mongodb://localhost:27017/carbontrack
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
OCR_SERVICE_URL=http://localhost:8000
OCR_TIMEOUT_MS=30000
UPLOAD_MAX_FILE_SIZE=5242880
```

These values are examples, not credentials. Use the environment-variable names referenced by the actual source code, and never commit your real `.env` file.

Install dependencies and start Express:

```powershell
Set-Location .\backend\server
npm install
npm run dev
```

### 2️⃣ Set up and run the OCR service

Open another terminal at the CarbonTrack root:

```powershell
Set-Location .\backend\ai-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Configure `TESSERACT_CMD` if required. Set `OCR_MOCK_MODE=false` when testing genuine OCR, using the configuration mechanism supported by the actual service.

Start FastAPI:

```powershell
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

### 3️⃣ Start the frontend

Open another terminal at the CarbonTrack root:

```powershell
Set-Location .\frontend
npm install
npm run dev
```

Open the local URL printed by Vite, commonly:

```text
http://localhost:5173
```

The existing Vite proxy should route `/api` requests to Express. Verify `frontend/vite.config.ts` and `frontend/src/services/api.ts` if requests fail.

### 4️⃣ Verify service health

| Service | Local URL |
|---|---|
| 🌐 Frontend during development | `http://localhost:5173` |
| 🖥️ Express health check | `http://localhost:5000/api/health` |
| 🐍 OCR health check | `http://localhost:8000/health` |

Confirm that MongoDB is connected to the intended persistent database. An in-memory fallback, when enabled, is not durable and may lose records after the process stops.

---

## 🌐 Temporary Public Showcase

CarbonTrack can optionally be demonstrated through a temporary HTTPS URL using **Cloudflare Quick Tunnel**.

The intended setup is:

1. Build the existing frontend.
2. Start the Python OCR service.
3. Start Express with the correct environment configuration.
4. Serve the built frontend through the existing backend if configured for this workflow.
5. Verify database and OCR health.
6. Start the tunnel against the public website entry point.
7. Share the actual HTTPS URL generated by the running tunnel.

The repository includes the intended Windows scripts:

- `start-showcase.ps1`
- `stop-showcase.ps1`

From a PowerShell terminal opened at the CarbonTrack root, the intended startup command is:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\start-showcase.ps1
```

To stop the services started by the launcher:

```powershell
.\stop-showcase.ps1
```

**Important:** Verify that these scripts work in the current checkout before relying on them. The existence of a launcher does not prove that all services start successfully.

### 📱 Access from mobile devices

When the local services and tunnel are working, the generated HTTPS URL can be opened through a browser on a phone, tablet or desktop.

The laptop must remain awake, connected to the internet, and running the services and tunnel for the website to remain accessible.

- Share the actual URL generated by Cloudflare.
- Do not hardcode a temporary tunnel URL into the source code.
- Do not expose MongoDB or the OCR service directly to the internet.
- Test login, receipt uploads and API calls through the public link before sharing it.

Quick Tunnels are intended for temporary development and showcase access, not permanent production hosting.

---

## 🧪 Testing

Run the existing checks from the appropriate directories. A passing test or successful build does not, on its own, establish that the complete application works end to end.

### 🎨 Frontend

```powershell
Set-Location .\frontend
npm install
npm run build
```

### 🖥️ Backend

```powershell
Set-Location .\backend\server
npm install
npm run build
npm run test:unit
```

### 🐍 OCR service

```powershell
Set-Location .\backend\ai-service
python -m pip install -r requirements.txt
python -m pytest -q
python -m compileall -q .
```

### ✅ End-to-End verification checklist

Before a demonstration, verify the following workflow:

- [ ] Unauthenticated visitors see the intended login/entry experience.
- [ ] Login and explicit Demo Mode entry work.
- [ ] Logout remains effective after refresh.
- [ ] MongoDB uses the intended persistent storage.
- [ ] Tesseract is installed and genuine OCR is working.
- [ ] Receipt upload completes successfully.
- [ ] Extracted fields and CO₂e estimates are displayed clearly.
- [ ] The saved receipt appears in History.
- [ ] Editing or deleting a test receipt updates dependent totals.
- [ ] Dashboard and Analytics reflect the saved records.
- [ ] Profile and eco-tip interactions work as intended.
- [ ] Demo and real-user data remain isolated.
- [ ] The public HTTPS URL works when the tunnel is running.

---

## ⚠️ Limitations and Important Notes

- 🌱 **Estimated emissions:** Results depend on extracted receipt information, product matching, quantity units, and the configured emission factors.
- 🔎 **OCR accuracy:** Blurry images and unusual receipt formats may require review or correction.
- 📚 **Emission-factor provenance:** Default values are illustrative unless their individual source and assumptions are traceable.
- 📊 **Recorded activity:** Dashboard and Profile statistics reflect recorded receipts, not every aspect of a person's real-world footprint.
- 🤖 **Assistant implementation:** The current assistant is rule-based rather than a connected generative language model.
- 🗄️ **Persistence:** Local data durability depends on the configured database and whether the application is using persistent MongoDB instead of an in-memory fallback.
- 🌐 **Temporary access:** The public showcase depends on the laptop, internet connection, services, and tunnel remaining online.

---

## 🔐 Security and Data Handling

- Never commit `.env` files containing real credentials.
- Keep MongoDB connection strings and JWT secrets on the backend.
- Ensure protected endpoints validate authentication and record ownership.
- Keep Demo Mode separate from real-user accounts.
- Avoid committing dependency directories, Python virtual environments, database dumps, nested Git metadata, or unnecessary generated archives.
- Review the staged files before every commit.
- Do not expose MongoDB or the private OCR service directly through a public tunnel.
- Rotate credentials if they have been exposed publicly.

---

## 🚀 Future Development

Possible directions for further development include:

- 📚 Replacing illustrative emission factors with a sourced, documented dataset.
- 🔬 Improving product matching, quantity normalization, and handling of uncertain OCR results.
- 📊 Enhancing analytics and personal reduction-plan tracking.
- 💾 Expanding persistent preference and activity tracking.
- 🧪 Increasing automated integration and end-to-end test coverage.
- 🌐 Evaluating long-term hosting options if public deployment is pursued.
- 🧠 Investigating novel technical contributions and intellectual-property protection with appropriate institutional guidance.

These are potential development directions, not claims that the features have already been implemented.

---

## 🌟 Closing Note

**CarbonTrack** combines receipt processing, OCR, carbon-footprint estimation and sustainability guidance in one full-stack application. Its purpose is to make the estimated environmental impact of recorded purchases easier to understand and to help users explore more sustainable alternatives.

The project was selected for the **SPP program** and achieved **3rd place among 9 teams** at its showcase.

**Built to make everyday purchase decisions more visible, understandable, and sustainability-conscious. 🌱♻️**
