# IntelliDoc AI Document Processing System 🤖📄

> **Production-grade Classify → Extract → Validate → Review pipeline**

[![License](https://img.shields.io/badge/license-MIT-blue)](#license) [![Python](https://img.shields.io/badge/python-3.10%2B-yellow)](#requirements) [![Status](https://img.shields.io/badge/status-beta-orange)](#features)

## 🚀 Overview

This repository contains a scalable, production-oriented document processing system that intelligently **classifies**, **extracts**, **validates**, and supports **human review** for unstructured documents (invoices, grade reports, receipts, etc.). The architecture is asynchronous and designed to handle high-volume workflows.

Key goals:

* Reliable extraction of structured data from images & PDFs
* Automated business-rule validation with HITL (Human-In-The-Loop) review
* Active learning support to improve extractors over time
* Persisted job history and real-time analytics

## ✨ Features

* ✅ **Asynchronous job queue** for long-running processing (non-blocking UI)
* 🧠 **Two-step classification pipeline** (document-type detection → specialized extractor)
* 🔍 **AI-powered extraction** (Gemini Pro Vision or pluggable model adapters)
* ✅ **Validation & enrichment** framework (business rules & heuristics)
* 🧑‍💻 **Human-in-the-loop (HITL)** review UI for corrections & approvals
* 📈 **Active learning dataset** collection for fine-tuning
* 📊 **Real-time analytics dashboard** with performance metrics
* 🗄️ **Persistent job history** stored in Firestore

## 📁 Project Structure

```
aidocument/
├── 📁 backend/                          # FastAPI Backend
│   ├── 📄 main.py                      # Main FastAPI application
│   ├── 📄 validation_rules.py          # Data validation logic
│   ├── 📄 requirements.txt             # Python dependencies
│   ├── 📄 serviceaccountkey.json       # Firebase credentials
│   ├── 📁 __pycache__/                 # Python cache files
│   └── 📁 venv/                        # Python virtual environment
│       ├── 📁 Include/                 # Python headers
│       ├── 📁 Lib/                     # Python libraries
│       │   └── 📁 site-packages/      # Installed packages
│       ├── 📁 Scripts/                 # Executable scripts
│       │   ├── 📄 activate             # Virtual env activation
│       │   ├── 📄 python.exe          # Python interpreter
│       │   ├── 📄 pip.exe              # Package installer
│       │   ├── 📄 uvicorn.exe          # ASGI server
│       │   └── 📄 ... (other tools)    # Other Python tools
│       └── 📄 pyvenv.cfg               # Virtual env config
│
├── 📁 frontend/                        # React Frontend
│   ├── 📁 src/                         # Source code
│   │   ├── 📁 components/              # React components
│   │   │   ├── 📄 Dashboard.js         # Main dashboard
│   │   │   ├── 📄 FileUpload.js        # File upload interface
│   │   │   ├── 📄 JobHistory.js        # Job history list
│   │   │   ├── 📄 Navigation.js        # Navigation bar
│   │   │   ├── 📄 ResultsViewer.js     # Results display
│   │   │   └── 📄 Statistics.js        # Analytics dashboard
│   │   ├── 📁 contexts/                # React contexts
│   │   │   ├── 📄 JobContext.js        # Job management state
│   │   │   └── 📄 WebSocketContext.js  # WebSocket handling
│   │   ├── 📄 App.js                   # Main app component
│   │   ├── 📄 index.js                 # App entry point
│   │   └── 📄 index.css                # Global styles
│   ├── 📁 public/                      # Static assets
│   │   ├── 📄 index.html               # HTML template
│   │   └── 📄 manifest.json            # PWA manifest
│   ├── 📁 node_modules/                # Node.js dependencies (ignored by Git)
│   ├── 📄 package.json                 # Node.js dependencies
│   ├── 📄 package-lock.json            # Dependency lock file
│   ├── 📄 tailwind.config.js           # Tailwind CSS config
│   └── 📄 postcss.config.js            # PostCSS config
│
├── 📁 .git/                            # Git repository data
├── 📄 README.md                        # Project documentation
└── 📄 .gitignore                       # Git ignore rules
```

## 🛠️ Technology Stack

* **Backend:** FastAPI, Uvicorn, Celery / RQ (recommended) for job queues
* **AI:** Google Gemini Pro Vision (or adapter for LayoutLM / Tesseract)
* **Storage & DB:** Firebase Firestore
* **Frontend:** Single-file SPA (vanilla JS) or replaceable with React
* **Deployment:** Docker (recommended) → Kubernetes for scale

## ⚙️ Prerequisites

* Python 3.10+
* Google Cloud project with Firestore and IAM service account
* Google AI API Key
* Docker Desktop (optional but recommended)

## 🧭 Quick Start (Local)

### 1. Clone

```bash
git clone https://github.com/rohit98626/AIdocumentprocessor.git
cd AIdocumentprocessor
```

### 2. Backend setup

```bash
cd backend
# Create & activate venv
# Windows
python -m venv venv
.\venv\Scripts\activate
# macOS / Linux
python3 -m venv venv
source venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file in `backend/` with at least:

```env
GOOGLE_API_KEY="your_google_ai_api_key_here"
GOOGLE_APPLICATION_CREDENTIALS="path/to/serviceAccountKey.json"
FIRESTORE_PROJECT_ID="your-firebase-project-id"
```

Download the `serviceAccountKey.json` from your Firebase project and place it in `backend/` (gitignored).

Run the backend:

```bash
uvicorn main:app --reload
# API will be available at http://127.0.0.1:8000
```

### 3. Frontend setup

---
### 📋 Prerequisites
- **Node.js 16+** ([Download](https://nodejs.org/))
- **npm** (comes with Node.js) or **yarn** ([Download](https://yarnpkg.com/))
- **Backend running** on `http://localhost:8000`

### 🚀 Quick Start

1. **Navigate to frontend directory**
   ```bash
   cd frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Start development server**
   ```bash
   npm start
   # or
   yarn start
   ```

4. **Open in browser**
   - Frontend will be available at: `http://localhost:3000`
   - The app will automatically reload when you make changes

---

## 🧩 Configuration & Environment

* Use `.env` for secrets and local overrides (already in `.gitignore`).
* For production: use Secret Manager (GCP) or vault, and never store service accounts in repo.

## 🔧 How the Pipeline Works (high-level)

1. **Upload** document via frontend
2. **Queue job** for async processing
3. **Classification** model detects document type
4. **Extraction** specialized AI extractor extracts fields
5. **Validation** rules run; suspicious docs are flagged
6. **HITL review** interface shows flagged docs for operator correction
7. **Save** corrected data back to Firestore and to the `corrections` dataset for active learning

## 📌 Example API Endpoints

* `POST /api/v1/upload` — upload a document (returns job id)
* `GET /api/v1/jobs/{job_id}` — check job status / results
* `POST /api/v1/review/{job_id}` — submit corrected data
* `GET /api/v1/metrics` — basic analytics

*(Adjust routes as needed in `main.py`.)*

## ✅ Validation Rules

Add or modify rules in `backend/validation_rules.py`. Keep business logic deterministic and unit-tested. Example checks include:

* Required fields presence (e.g., invoice number, date)
* Date parsing & sanity (not in the future / reasonable range)
* Numeric ranges & currency normalization
* Cross-field consistency checks

## 🔁 Active Learning & Retraining

* Corrections made during HITL should be saved to a `corrections` collection
* Periodically export corrections to create a labeled dataset for fine-tuning
* Example fine-tune targets: Layout-aware models like LayoutLM / Donut / custom vision models

## 🧪 Testing

* Unit-test validation rules and extractor adapters
* Integration tests for the async queue & job lifecycle
* End-to-end tests for example documents

## 🚢 Deployment Recommendations

* Containerize backend with Docker and use Kubernetes for auto-scaling
* Use managed Firestore for storage; use Cloud Run or GKE for backend
* Use Pub/Sub + Cloud Tasks or Celery + Redis for robust job processing
* Use Cloud Monitoring and Alerts for observability

## 🤝 Contributing

Contributions welcome! Please follow these steps:

1. Fork the repo
2. Create a feature branch `feature/your-feature`
3. Add tests & documentation
4. Open a PR describing changes

Please follow the established code style and keep changes small and reviewable.

## 🧾 License

This project is provided under the **MIT License**. See `LICENSE` for details.

## 📬 Contact

Maintainer: Rohit Kumar

Found an issue or want a feature? Open an Issue or submit a PR — happy to collaborate! 🙌

---

> *Tip:* If you want, I can also generate a ready-to-copy `README.md` file with small variations (short/long), or create a `Dockerfile` and `docker-compose.yml` to help you containerize the app.
