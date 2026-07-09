# TrafficVision AI – Smart Traffic Prediction & Congestion Management System

Welcome to **TrafficVision AI**. This is an enterprise-grade AI-powered traffic prediction and congestion management platform designed to help traffic authorities monitor traffic conditions, manage operator credentials, and prepare for future predictive workflows.

This workspace implements the completed **Week 1 Scope** of the project, focusing on user management, JWT authentication, role-based access control (RBAC), database seeding, and a metrics status dashboard.

---

## Folder Structure

```
TrafficVision-AI/
├── backend/                  # FastAPI Application codebase
│   ├── app/
│   │   ├── api/              # API Endpoint Routers (auth, profile, dashboard)
│   │   ├── core/             # Core settings, security helpers, and RBAC policies
│   │   ├── database/         # Database engine, connection lifecycle, and data seeding
│   │   ├── models/           # SQLAlchemy Declarative Models (User model)
│   │   ├── schemas/          # Pydantic validation schemas (auth_schema, user_schema)
│   │   ├── services/         # Business logic layer (auth, profile, dashboard services)
│   │   └── utils/            # JWT Token utilities
│   │   └── main.py           # FastAPI entrypoint, Lifespan hook, CORS definitions
│   ├── .env                  # Backend environment settings
│   └── Dockerfile            # Backend container instructions
├── frontend/                 # React.js SPA (Vite + Tailwind CSS + Axios)
│   ├── src/
│   │   ├── components/       # Shared UI parts (Navbar, Sidebar, ProtectedRoute guard)
│   │   ├── pages/            # Core views (Login portal, Dashboard console, Profile options, Users editor)
│   │   ├── services/         # Axios wrapper and API functions (api.js)
│   │   ├── App.jsx           # React Router pathways and Global Slate wrapper
│   │   ├── index.css         # Tailwind styles & premium glassmorphism variables
│   │   └── main.jsx          # React app entry point
│   ├── tailwind.config.js    # Tailwind layout overrides
│   ├── postcss.config.js     # PostCSS loader hooks
│   └── Dockerfile            # Frontend container instructions
├── docker-compose.yml        # Multi-container local orchestration configuration
├── requirements.txt          # Python package requirements
└── README.md                 # Project instructions
```

---

## Tech Stack

- **Frontend**: React.js 19 (via Vite), React Router v6, Axios, Tailwind CSS v3
- **Backend**: FastAPI, Python 3.12+, SQLAlchemy ORM, Pydantic, JWT (python-jose), Bcrypt
- **Database**: PostgreSQL (fallback database support: SQLite)
- **DevOps**: Docker, Docker Compose

---

## Environment Configuration

A `.env` template has been configured in the `backend/` folder. Ensure it contains the following variables:

```ini
# Database settings
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/trafficvision
SQLITE_FALLBACK_URL=sqlite:///./trafficvision.db

# JWT Security settings
JWT_SECRET_KEY=4a78c1ef9bcfa1d8e6db8f90a91176b666a7b32efb678f4de13a1a9e88d0879c
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

# Seeding settings
SEED_ADMIN_EMAIL=admin@trafficvision.ai
SEED_ADMIN_PASSWORD=admin123
SEED_OPERATOR_EMAIL=operator@trafficvision.ai
SEED_OPERATOR_PASSWORD=operator123
```

---

## API Documentation

The FastAPI application provides built-in interactive OpenAPI Swagger documentation. Once running, visit:
- **Swagger UI**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc UI**: [http://localhost:8000/redoc](http://localhost:8000/redoc)

### Core Endpoints

#### 1. Authentication (`/api/auth`)
- `POST /api/auth/login`: Authenticates an operator or admin. Returns JWT token and user info.
- `POST /api/auth/register`: Public/admin user creation route.
- `GET /api/auth/me`: Fetches current session details (requires Bearer JWT).
- `GET /api/auth/users`: Admins can list all users.
- `PUT /api/auth/users/{id}/role`: Admins can edit roles (ADMIN / OPERATOR).
- `PUT /api/auth/users/{id}/toggle-active`: Admins can activate or deactivate accounts.

#### 2. Profile Management (`/api/profile`)
- `GET /api/profile`: Retrieves current profile information.
- `PUT /api/profile`: Updates full name and email.
- `PUT /api/profile/change-password`: Modifies current account password.

#### 3. System Dashboard (`/api/dashboard`)
- `GET /api/dashboard`: Fetches user telemetry (Total & Active), system health status, traffic load level, and server timestamp.

---

## Setup & Running Instructions

### Option 1: Native Execution (Local Machine)

#### 1. Run the Backend (FastAPI)
1. Navigate to the project root directory.
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Run the database test/validator to initialize the local SQLite database (`trafficvision.db`) and seed initial users:
   ```bash
   # Run from root folder:
   $env:PYTHONPATH="D:\Lib\site-packages"  # on Windows, if required
   python backend/test_db.py
   ```
4. Start the FastAPI development server:
   ```bash
   python -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
   ```

#### 2. Run the Frontend (React + Vite)
1. Navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Start the Vite React development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to [http://localhost:5173](http://localhost:5173).

---

### Option 2: Docker Compose Orchestration (Recommended for Production)

If Docker Desktop is running on your machine, you can spin up the entire cluster (PostgreSQL + FastAPI + React) in a single command.

1. Navigate to the root directory containing `docker-compose.yml`.
2. Build and launch all containers:
   ```bash
   docker compose up --build
   ```
3. The React web app will be available at [http://localhost:5173](http://localhost:5173).
4. The API swagger will be available at [http://localhost:8000/docs](http://localhost:8000/docs).
5. The PostgreSQL instance will bind to port `5432`.

---

## Default Seed Credentials

Upon database initialization, the system seeds two default test accounts:

1. **System Administrator**
   - **Email**: `admin@trafficvision.ai`
   - **Password**: `admin123`
   - **Role**: `ADMIN`
2. **Traffic Operator**
   - **Email**: `operator@trafficvision.ai`
   - **Password**: `operator123`
   - **Role**: `OPERATOR`
