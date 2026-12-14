# FloodGuard — Urban Flood Risk Platform

**Smarter Flood Management. A Safer Tomorrow.**

FloodGuard is a full-stack geospatial flood risk analysis platform for Paris. It combines official Paris PPRI flood-zone polygons, Paris pluvial (stormwater) zoning, 25+ years of daily Paris rainfall history, live Seine-Austerlitz river-level observations, and real-time Open-Meteo forecasts into an interactive map and risk-assessment dashboard.

---

## Features

- **Interactive Paris Flood Map (`/dashboard/map`)**
  - Four map layers: **Standard Map** (OpenStreetMap), **Satellite** (Esri World Imagery), **Terrain** (OpenTopoMap), and **Flood Zones** (live PPRI GeoJSON overlay).
  - Landmark, arrondissement, and street search powered by curated Paris locations + OpenStreetMap Nominatim.
  - Live PPRI zone, proximity-to-Seine, and pluvial drainage threshold badge on every map click.
  - One-click **Live** rainfall preset using today's Open-Meteo Paris forecast, plus `mm` / `cm` unit switching.
- **Data-Driven Risk Engine (`POST /api/analyze-flood`)**
  - Evaluates point-in-polygon membership and haversine proximity across **1,653 PPRI flood-zone polygons** (`BSH`, `BCH`, `BS`, `BC`, `R`, `S`, `V`).
  - Applies local stormwater retention thresholds (`10 mm`, `16 mm`, `30 mm`) from `zonage_pluvial_paris.geojson`.
  - Calibrates rainfall severity against historical Paris daily percentiles (`paris_rainfall_daily.csv`) and live Seine Austerlitz river stage (`seine_austerlitz_daily.csv`).
- **Results, Heatmap & PDF Export (`/dashboard/results`)**
  - Risk gauge (`Low` / `Moderate` / `High`), spatial heatmap overlay, estimated flood depth, impact time, affected area, tailored recommendations, and downloadable PDF reports (`jsPDF`).
  - Persistent recent-analyses history (`GET /api/history`).
- **Multi-language & Informational Pages**
  - English / French UI toggle in `/settings`, plus `/about` and `/how-it-works`.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Leaflet, jsPDF, Lucide Icons |
| Backend | FastAPI, Uvicorn, Pydantic v2 (Python 3.12+) |
| Data | Paris PPRI GeoJSON, Paris Pluvial Zoning GeoJSON, Open-Meteo Historical Rainfall CSV, Hub'Eau Seine-Austerlitz Observations CSV |
| Deployment | Docker, Docker Compose, Render (`render.yaml`), Vercel, GitHub Actions CI |

---

## Project Structure

```text
floodguard/
├── backend/
│   ├── main.py              # FastAPI app & flood risk engine
│   ├── requirements.txt
│   ├── start.sh             # Local dev launcher
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/             # Next.js routes (/dashboard/map, /dashboard/results, /about, /how-it-works, /settings)
│   │   ├── components/      # FloodMap, WaterInputPanel, TopNav, LeftRail, PageShell, GlassCard
│   │   ├── context/         # AnalysisContext, LanguageContext
│   │   └── lib/api.ts       # Typed backend API client
│   ├── package.json
│   ├── Dockerfile
│   └── .env.example
├── data/
│   ├── ppri_inondations_paris.geojson
│   ├── zonage_pluvial_paris.geojson
│   ├── paris_rainfall_daily.csv
│   └── seine_austerlitz_daily.csv
├── docs/
│   ├── DEPLOYMENT.md
│   └── ui/                  # UI reference mockups
├── .github/workflows/ci.yml
├── docker-compose.yml
└── render.yaml
```

---

## Quick Start (Local Development)

### 1. Start the Backend (Port 8000)

```bash
cd backend
./start.sh
```

Or manually:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 2. Start the Frontend (Port 3000)

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Docker Compose

Run both services in production mode:

```bash
docker compose up --build
```

- Frontend: [http://localhost:3000](http://localhost:3000)
- Backend API: [http://localhost:8000](http://localhost:8000)
- Healthcheck: [http://localhost:8000/health](http://localhost:8000/health)

For cloud deployment (Vercel + Render / Railway), see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Health status and loaded dataset counts |
| `GET` | `/api/locations?q=` | Curated Paris landmarks + PPRI zones + optional Nominatim street search |
| `GET` | `/api/zone-info?lat=&lng=` | Live PPRI zonage, distance to nearest PPRI zone, pluvial threshold, Seine stage |
| `GET` | `/api/flood-zones` | Simplified PPRI GeoJSON FeatureCollection for map overlay |
| `GET` | `/api/weather/paris` | Live Open-Meteo Paris rainfall forecast (with historical P95 fallback) |
| `POST` | `/api/analyze-flood` | Compute flood risk %, level, depth, impact time, heatmap points, and recommendations |
| `GET` | `/api/history` | List up to 20 recent flood analyses |
| `DELETE` | `/api/history` | Clear saved analysis history |
