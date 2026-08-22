# TrafficVision AI — System Architecture & Cloud Infrastructure Reference

## 1. Overview
TrafficVision AI is designed as a modular, scalable, multi-container microservice platform for real-time traffic monitoring, AI-powered congestion forecasting, and route optimization.

---

## 2. System Component Diagram

```
+-----------------------------------------------------------------------------------+
|                                 USER CLIENTS                                      |
|            Mobile Browsers | Tablet | Desktop Web Application (React SPA)         |
+-----------------------------------------------------------------------------------+
                                         |
                                         | HTTP / REST (Vite SPA)
                                         v
+-----------------------------------------------------------------------------------+
|                               TRAFFICVISION BACKEND                               |
|                           FastAPI (Python 3.12 / Uvicorn)                         |
|  - JWT Authentication & RBAC Policy Engine                                        |
|  - Traffic Monitoring, Incident Processing & Alerts                               |
|  - Navigation Routing & Geocoding Service                                         |
|  - Analytics & System Telemetry Endpoint                                          |
+-----------------------------------------------------------------------------------+
       |                                |                                   |
       | DB Connection                  | External API                      | HTTP Inference
       v                                v                                   v
+-----------------------+   +-----------------------+   +---------------------------+
| PostgreSQL 16 (DB)    |   | TomTom Traffic API    |   | AI Engine Microservice    |
| Users, Roads, Alerts, |   | Flow Tiles, Incidents,|   | Python FastAPI            |
| Traffic History, Logs |   | Routing & Geocoding   |   | XGBoost, RF, LSTM Models  |
+-----------------------+   +-----------------------+   +---------------------------+
```

---

## 3. Microservice Architecture

### 1. Frontend SPA (`frontend/`)
- **Technology**: React 19, Vite 8, Tailwind CSS v3, React Router v7, Leaflet / React-Leaflet
- **Responsibilities**: Interactive traffic dashboard, Leaflet map view, location routing search, analytics charts, alerts drawer, responsive layout.
- **Build Output**: Static assets compiled via `npm run build` into `dist/`.

### 2. Backend API (`backend/`)
- **Technology**: FastAPI, SQLAlchemy ORM, Pydantic v2, Python-Jose (JWT), Bcrypt
- **Responsibilities**: Session management, user permissions (ADMIN / OPERATOR), road network registry, TomTom proxying, traffic status aggregator, fallback AI prediction engine.

### 3. AI Engine Microservice (`ai-engine/`)
- **Technology**: FastAPI, Python 3.12, Scikit-Learn, XGBoost, NumPy, Pandas
- **Responsibilities**: Isolated Machine Learning inference container exposing `POST /predict` and `POST /train` endpoints for traffic speed and congestion forecasting.

### 4. Database Service (`database`)
- **Technology**: PostgreSQL 16 Alpine
- **Responsibilities**: Relational persistence for user accounts, road geometries, traffic history intervals, active alerts, and AI prediction logs. Fallback SQLite engine supported for local non-Docker development.

---

## 4. Cloud Deployment Strategy

The application is cloud-ready and can be deployed to any major cloud provider:

### Recommended Cloud Architectures:

#### Option A: Managed Container Orchestration (AWS ECS / GCP Cloud Run / Azure Container Apps)
- **Frontend**: Served via Amazon CloudFront / S3 or Vercel / Netlify.
- **Backend API**: Deployed on AWS ECS Fargate or GCP Cloud Run.
- **AI Engine**: Deployed on GCP Cloud Run / AWS ECS.
- **Database**: AWS RDS PostgreSQL or GCP Cloud SQL.

#### Option B: Cloud PaaS (Render / Railway / Fly.io)
- **Frontend**: Render Static Site (connected to Git repository).
- **Backend**: Render Web Service (FastAPI container).
- **AI Engine**: Render Private Microservice.
- **Database**: Managed PostgreSQL instance.

---

## 5. Security & Secret Management

1. **API Keys & Secrets**: Secret credentials (`JWT_SECRET_KEY`, `TOMTOM_API_KEY`, `DATABASE_URL`) are read exclusively from environment variables (`.env`).
2. **CORS Policy**: Configured in `backend/app/main.py` via `settings.ALLOWED_ORIGINS`.
3. **Password Security**: Passwords hashed using bcrypt.
4. **JWT Expiration**: Access tokens expire in 60 minutes.
