# TrafficVision AI — Deployment Guide

This guide provides step-by-step instructions for building, running, monitoring, and deploying TrafficVision AI locally using Docker Compose or on cloud infrastructure.

---

## 1. Prerequisites

Before running the application, ensure your environment has:
- **Docker Desktop** (version 24.0+ recommended)
- **Docker Compose** (v2.20+)
- **Git**
- **Node.js 20+** & **Python 3.12+** (only required for native local development)

---

## 2. Quickstart with Docker Compose

### Step 1: Clone Repository & Create Environment File
```bash
git clone https://github.com/lohithss2025-sketch/trafficvisionAI.git
cd trafficvisionAI

# Copy environment template
cp .env.example .env
```

### Step 2: Configure Environment Variables
Edit `.env` and configure your settings:
```ini
DATABASE_URL=postgresql://postgres:postgres@database:5432/trafficvision
JWT_SECRET_KEY=generate_a_secure_random_string_here
TOMTOM_API_KEY=your_tomtom_api_key_here
AI_ENGINE_URL=http://ai-engine:8001
```

### Step 3: Build & Launch Containers
Spin up all 4 microservices (PostgreSQL, Backend, AI Engine, Frontend):
```bash
docker compose up --build -d
```

---

## 3. Service Health & Status Verification

Check container statuses:
```bash
docker compose ps
```

Expected healthy output:
```
NAME                       IMAGE                         COMMAND                  SERVICE      CREATED          STATUS                    PORTS
trafficvision_db           postgres:16-alpine            "docker-entrypoint.s…"   database     10 seconds ago   healthy                   0.0.0.0:5432->5432/tcp
trafficvision_ai_engine    trafficvisionai-ai-engine     "uvicorn main:app --…"   ai-engine    10 seconds ago   healthy                   0.0.0.0:8001->8001/tcp
trafficvision_backend      trafficvisionai-backend       "uvicorn app.main:ap…"   backend      10 seconds ago   healthy                   0.0.0.0:8000->8000/tcp
trafficvision_frontend     trafficvisionai-frontend      "docker-entrypoint.s…"   frontend     10 seconds ago   running                   0.0.0.0:5173->5173/tcp
```

### Access URLs:
- **Frontend Portal**: [http://localhost:5173](http://localhost:5173)
- **Backend API Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Backend Health Check**: [http://localhost:8000/health](http://localhost:8000/health)
- **AI Engine Health Check**: [http://localhost:8001/health](http://localhost:8001/health)

---

## 4. Container Management Commands

### Viewing Real-Time Logs:
```bash
# View all container logs
docker compose logs -f

# View backend logs only
docker compose logs -f backend

# View AI engine logs only
docker compose logs -f ai-engine
```

### Stopping Services:
```bash
docker compose stop
```

### Restarting Services:
```bash
docker compose restart
```

### Stopping & Removing Volume Data:
```bash
docker compose down -v
```
