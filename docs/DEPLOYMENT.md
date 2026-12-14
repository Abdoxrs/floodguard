# Deployment Guide

FloodGuard can be deployed either as a unified **Docker Compose** stack or split across **Render / Railway** (backend) and **Vercel** (frontend).

---

## Option 1: Docker Compose (Single Host / VPS)

### Prerequisites
- Docker Engine 24+ and Docker Compose v2+

### Steps
1. Clone the repository and enter the project directory:
   ```bash
   git clone <your-github-repo-url>
   cd floodguard
   ```
2. (Optional) If deploying behind a domain, update `NEXT_PUBLIC_API_URL` and `CORS_ORIGINS` in `docker-compose.yml` to match your public URLs.
3. Build and start:
   ```bash
   docker compose up -d --build
   ```
4. Verify:
   - `curl http://localhost:8000/health`
   - Open `http://localhost:3000`

---

## Option 2: Cloud Deployment (Render Backend + Vercel Frontend)

### A. Deploy Backend on Render
1. Push this repository to GitHub.
2. In Render, click **New + -> Blueprint** and select your repository.
3. Render automatically detects `render.yaml` and builds `./backend/Dockerfile`.
4. After deployment, copy the backend URL (e.g. `https://floodguard-backend.onrender.com`) and verify `https://<backend-url>/health`.
5. Once your frontend URL is known, tighten `CORS_ORIGINS` in Render's environment variables to your exact Vercel domain (e.g. `https://floodguard.vercel.app`).

### B. Deploy Frontend on Vercel
1. In Vercel, import the same GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Add Environment Variable:
   - `NEXT_PUBLIC_API_URL` = `https://<your-render-backend-url>` (no trailing slash)
4. Click **Deploy**.

---

## Environment Variables

### Backend (`backend/.env.example`)
| Variable | Default | Description |
|---|---|---|
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated allowed origins (or `*`) |
| `PORT` | `8000` | HTTP port for Uvicorn |

### Frontend (`frontend/.env.example`)
| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Base URL of the FastAPI backend |
