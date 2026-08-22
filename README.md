# TrafficVision AI – Smart Traffic Prediction & Congestion Management System

Welcome to **TrafficVision AI**. TrafficVision AI is an enterprise-grade AI-powered traffic prediction, real-time monitoring, and congestion management platform designed to assist traffic authorities, operators, and commuters with real-time road conditions, navigation routing, traffic analytics, and predictive AI insights.

---

## Key Features

- **Authentication & RBAC**: Secure JWT authentication with role-based access control (Admin & Operator workflows).
- **Traffic Monitoring & Live Map**: Real-time traffic flow visualization, interactive Leaflet maps, speed metrics, and segment status.
- **Traffic Aware Navigation**: Location search, start-to-destination route calculation, alternative routes (fastest, shortest, least-congested), step-by-step instructions, and off-route recalculation.
- **Traffic Alerts & Incident Management**: Active incident reporting, 5 km radius location filtering, severity tags, and notification dismissal.
- **Traffic Analytics & Heatmaps**: Hourly speed trend charts, congestion distributions, and spatial density heatmaps.
- **AI Predictive Engine**: Machine Learning forecasting (XGBoost, Random Forest Classifier, LSTM) providing 30m, 1h, and 2h future speed predictions, delay estimation, and automated detour recommendations.
- **Microservices Architecture**: Multi-container Docker deployment with PostgreSQL database, FastAPI backend, isolated Python AI engine microservice, and Vite React SPA.

---

## System Architecture & Folder Structure

```
trafficvisionAI/
├── ai-engine/                # Dedicated AI Inference & Training Microservice
│   ├── main.py               # FastAPI endpoints (/health, /predict, /train)
│   ├── Dockerfile            # Container configuration for AI Engine
│   └── requirements.txt      # Python dependencies for ML models
├── backend/                  # FastAPI Core Backend Application
│   ├── app/
│   │   ├── api/              # Routers (auth, traffic, navigation, alerts, analytics, profile)
│   │   ├── core/             # Security helpers, RBAC, application settings
│   │   ├── database/         # PostgreSQL connection & seeding scripts
│   │   ├── models/           # SQLAlchemy Declarative Database Models
│   │   ├── schemas/          # Pydantic validation schemas
│   │   ├── services/         # Business logic, TomTom integration & ML services
│   │   └── main.py           # FastAPI entrypoint & health checks
│   └── Dockerfile            # Container configuration for Backend API
├── frontend/                 # React SPA (Vite + Tailwind CSS + Axios + Leaflet)
│   ├── src/
│   │   ├── components/       # Shared UI parts (Navbar, Sidebar, ProtectedRoute, Leaflet maps)
│   │   ├── pages/            # App pages (Landing, Login, Monitoring, Live Map, Navigation, Analytics, AI Insights)
│   │   ├── services/         # API client wrappers
│   │   └── App.jsx           # React Router & Suspense code-splitting
│   └── Dockerfile            # Container configuration for Frontend SPA
├── docs/                     # Project Documentation
│   ├── testing.md            # Validation checklist & automated test reports
│   ├── deployment.md         # Production deployment & Docker guide
│   └── architecture.md       # Microservices & cloud deployment architecture
├── tests/                    # Pytest Backend Automated Test Suite
├── docker-compose.yml        # Multi-container local orchestration configuration
├── pytest.ini                # Pytest configuration file
├── .env.example              # Environment configuration template
└── README.md                 # Project README
```

---

## Tech Stack

- **Frontend**: React.js 19 (via Vite), React Router v7, Axios, Tailwind CSS v3, Leaflet, Recharts
- **Backend API**: FastAPI, Python 3.12, SQLAlchemy ORM, Pydantic v2, JWT (python-jose), Bcrypt
- **AI Engine Microservice**: FastAPI, Scikit-Learn, XGBoost, NumPy, Pandas
- **Database**: PostgreSQL 16 Alpine (with local SQLite fallback support)
- **DevOps & Containerization**: Docker, Docker Compose

---

## Environment Configuration

Copy `.env.example` to create your local `.env` configuration file:

```bash
cp .env.example .env
```

Key environment variables:
```ini
DATABASE_URL=postgresql://postgres:postgres@database:5432/trafficvision
JWT_SECRET_KEY=your_jwt_secret_key_here
TOMTOM_API_KEY=your_tomtom_api_key_here
BACKEND_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173
AI_ENGINE_URL=http://ai-engine:8001
```

---

## Running the Application

### Option 1: Docker Compose (Recommended)

Spin up all 4 microservices (PostgreSQL, Backend API, AI Engine, Frontend SPA) in a single command:

```bash
docker compose up --build -d
```

#### Service URLs:
- **Frontend App**: [http://localhost:5173](http://localhost:5173)
- **Backend API Swagger**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Backend Health Check**: [http://localhost:8000/health](http://localhost:8000/health)
- **AI Engine Health Check**: [http://localhost:8001/health](http://localhost:8001/health)

---

### Option 2: Native Local Execution

#### 1. Backend API & Database Initialization:
```bash
# Install Python dependencies
pip install -r requirements.txt

# Run database initializer & seed default credentials
python backend/app/database/init_db.py

# Start FastAPI server
uvicorn backend.app.main:app --reload --port 8000
```

#### 2. AI Engine Microservice:
```bash
cd ai-engine
pip install -r requirements.txt
uvicorn main:app --reload --port 8001
```

#### 3. Frontend React SPA:
```bash
cd frontend
npm install
npm run dev
```

---

## Testing & Validation

### Automated Backend Tests:
Run the complete Pytest suite (25 tests covering auth, traffic, navigation, alerts, analytics, and AI predictions):

```bash
python -m pytest tests/ -v
```

### Frontend Production Build Verification:
Validate that the React SPA compiles with zero errors and optimized chunk splitting:

```bash
cd frontend
npm run build
```

Detailed testing reports and manual validation checklists are available in [docs/testing.md](file:///d:/smart%20ai%20traffic%20congestion/docs/testing.md).

---

## Default Test Account Credentials

Upon database initialization, the system seeds two default test accounts:

1. **System Administrator**
   - **Email**: `admin@trafficvision.ai`
   - **Password**: `admin123`
   - **Role**: `ADMIN`

2. **Traffic Operator**
   - **Email**: `operator@trafficvision.ai`
   - **Password**: `operator123`
   - **Role**: `OPERATOR`
