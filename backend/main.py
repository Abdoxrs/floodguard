"""FloodGuard backend: FastAPI service for Paris flood risk analysis."""

from __future__ import annotations

import csv
import json
import math
import os
import random
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR.parent / "data"

PPRI_FILE = str(DATA_DIR / "ppri_inondations_paris.geojson")
PLUVIAL_FILE = str(DATA_DIR / "zonage_pluvial_paris.geojson")
RAINFALL_FILE = str(DATA_DIR / "paris_rainfall_daily.csv")
SEINE_FILE = str(DATA_DIR / "seine_austerlitz_daily.csv")
HISTORY_FILE = str(DATA_DIR / "analysis_history.json")

PARIS_BBOX = {
    "lon_min": 2.224,
    "lon_max": 2.470,
    "lat_min": 48.815,
    "lat_max": 48.902,
}

# Curated Paris landmarks, neighborhoods & arrondissements for instant local search
PARIS_PLACES: list[dict[str, Any]] = [
    {"name": "Eiffel Tower (Champ de Mars)", "area": "7th Arrondissement", "lat": 48.8584, "lng": 2.2945},
    {"name": "Notre-Dame de Paris (Île de la Cité)", "area": "4th Arrondissement", "lat": 48.8530, "lng": 2.3499},
    {"name": "Louvre Museum", "area": "1st Arrondissement", "lat": 48.8606, "lng": 2.3376},
    {"name": "Châtelet – Les Halles", "area": "1st Arrondissement", "lat": 48.8583, "lng": 2.3472},
    {"name": "Montmartre (Sacré-Cœur)", "area": "18th Arrondissement", "lat": 48.8867, "lng": 2.3431},
    {"name": "Bercy Village", "area": "12th Arrondissement", "lat": 48.8335, "lng": 2.3867},
    {"name": "Gare d'Austerlitz (Seine Station)", "area": "13th Arrondissement", "lat": 48.8422, "lng": 2.3655},
    {"name": "Gare de Lyon", "area": "12th Arrondissement", "lat": 48.8443, "lng": 2.3744},
    {"name": "Bastille", "area": "11th Arrondissement", "lat": 48.8533, "lng": 2.3692},
    {"name": "République", "area": "10th Arrondissement", "lat": 48.8675, "lng": 2.3638},
    {"name": "Nation", "area": "11th/12th Arrondissement", "lat": 48.8484, "lng": 2.3959},
    {"name": "Champs-Élysées", "area": "8th Arrondissement", "lat": 48.8698, "lng": 2.3078},
    {"name": "Trocadéro", "area": "16th Arrondissement", "lat": 48.8628, "lng": 2.2875},
    {"name": "Belleville", "area": "20th Arrondissement", "lat": 48.8721, "lng": 2.3849},
    {"name": "Parc André Citroën (Javel)", "area": "15th Arrondissement", "lat": 48.8415, "lng": 2.2738},
    {"name": "Batignolles", "area": "17th Arrondissement", "lat": 48.8842, "lng": 2.3186},
    {"name": "Place d'Italie", "area": "13th Arrondissement", "lat": 48.8315, "lng": 2.3556},
    {"name": "Montparnasse", "area": "14th Arrondissement", "lat": 48.8422, "lng": 2.3219},
    {"name": "Parc des Buttes-Chaumont", "area": "19th Arrondissement", "lat": 48.8809, "lng": 2.3828},
    {"name": "Canal Saint-Martin", "area": "10th Arrondissement", "lat": 48.8717, "lng": 2.3652},
]

ZONAGE_RISK = {
    "BSH": "High",
    "BCH": "High",
    "BS": "Moderate",
    "BC": "Moderate",
    "R": "Moderate",
    "S": "Moderate",
    "V": "Low",
}

ZONAGE_BASE_SCORE = {
    "BSH": 54.0,
    "BCH": 50.0,
    "BS": 36.0,
    "BC": 30.0,
    "R": 32.0,
    "S": 34.0,
    "V": 16.0,
}


def load_json(path: str) -> dict[str, Any]:
    with open(path, "r", encoding="utf-8") as fh:
        return json.load(fh)


def haversine_m(lon1: float, lat1: float, lon2: float, lat2: float) -> float:
    r = 6371000.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def point_in_ring(lon: float, lat: float, ring: list[list[float]]) -> bool:
    inside = False
    n = len(ring)
    j = n - 1
    for i in range(n):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > lat) != (yj > lat):
            x_int = (xj - xi) * (lat - yi) / (yj - yi) + xi
            if lon < x_int:
                inside = not inside
        j = i
    return inside


def _polygon_contains(lon: float, lat: float, rings: list[list[list[float]]]) -> bool:
    if not rings or not point_in_ring(lon, lat, rings[0]):
        return False
    for hole in rings[1:]:
        if point_in_ring(lon, lat, hole):
            return False
    return True


def point_in_polygon(lon: float, lat: float, geometry: dict[str, Any]) -> bool:
    gtype = geometry.get("type")
    coords = geometry.get("coordinates", [])
    if gtype == "Polygon":
        return _polygon_contains(lon, lat, coords)
    if gtype == "MultiPolygon":
        return any(_polygon_contains(lon, lat, poly) for poly in coords)
    return False


def polygon_area_m2(lon_lat_coords: list[list[float]]) -> float:
    if len(lon_lat_coords) < 3:
        return 0.0
    lats = [c[1] for c in lon_lat_coords]
    mean_lat = math.radians(sum(lats) / len(lats))
    m_per_deg_lat = 111132.92
    m_per_deg_lon = 111412.84 * math.cos(mean_lat)
    pts = [(c[0] * m_per_deg_lon, c[1] * m_per_deg_lat) for c in lon_lat_coords]
    area = 0.0
    for i in range(len(pts)):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % len(pts)]
        area += x1 * y2 - x2 * y1
    return abs(area) / 2.0


def _geom_bbox(geometry: dict[str, Any]) -> tuple[float, float, float, float]:
    gtype = geometry.get("type")
    coords = geometry.get("coordinates", [])
    pts: list[list[float]] = []
    if gtype == "Polygon" and coords:
        pts = coords[0]
    elif gtype == "MultiPolygon" and coords:
        for poly in coords:
            if poly:
                pts.extend(poly[0])
    if not pts:
        return (0.0, 0.0, 0.0, 0.0)
    lons = [p[0] for p in pts]
    lats = [p[1] for p in pts]
    return (min(lons), min(lats), max(lons), max(lats))


def load_ppri_zones() -> list[dict[str, Any]]:
    data = load_json(PPRI_FILE)
    zones = []
    for feat in data.get("features", []):
        props = feat.get("properties") or {}
        geom = feat.get("geometry")
        if not geom:
            continue
        coords = geom.get("coordinates", [])
        outer = coords[0] if geom.get("type") == "Polygon" and coords else []
        gp = props.get("geo_point_2d") or {}
        zones.append(
            {
                "objectid": props.get("objectid"),
                "zonage": props.get("zonage"),
                "area_m2": props.get("st_area_shape") or polygon_area_m2(outer),
                "centroid": (float(gp.get("lon", 0.0)), float(gp.get("lat", 0.0))),
                "bbox": _geom_bbox(geom),
                "geometry": geom,
            }
        )
    return zones


def load_pluvial_zones() -> list[dict[str, Any]]:
    if not os.path.exists(PLUVIAL_FILE):
        return []
    data = load_json(PLUVIAL_FILE)
    zones = []
    for feat in data.get("features", []):
        props = feat.get("properties") or {}
        geom = feat.get("geometry")
        if not geom:
            continue
        ztype = str(props.get("type") or "")
        m = re.search(r"(\d+)\s*mm", ztype)
        threshold_mm = float(m.group(1)) if m else 30.0
        zones.append({"type": ztype, "threshold_mm": threshold_mm, "geometry": geom})
    return zones


def load_rainfall_stats() -> dict[str, float]:
    stats = {
        "max_daily_mm": 54.6,
        "p95_daily_mm": 12.3,
        "p99_daily_mm": 21.3,
        "mean_daily_mm": 2.0,
        "count": 0,
    }
    if not os.path.exists(RAINFALL_FILE):
        return stats
    with open(RAINFALL_FILE, "r", encoding="utf-8") as fh:
        lines = fh.readlines()
    start = 0
    for i, line in enumerate(lines):
        if line.startswith("time,"):
            start = i + 1
            break
    values = []
    for line in lines[start:]:
        parts = line.strip().split(",")
        if len(parts) < 2:
            continue
        try:
            v = float(parts[1])
            if v > 0:
                values.append(v)
        except ValueError:
            continue
    if values:
        values.sort()
        n = len(values)
        stats["max_daily_mm"] = values[-1]
        stats["p95_daily_mm"] = values[min(n - 1, int(n * 0.95))]
        stats["p99_daily_mm"] = values[min(n - 1, int(n * 0.99))]
        stats["mean_daily_mm"] = sum(values) / n
        stats["count"] = n
    return stats


def load_seine_stats() -> dict[str, float]:
    """Load Seine river level observations (in meters) from Hub'Eau CSV."""
    stats = {"latest_m": 0.94, "mean_m": 0.94, "max_m": 1.0, "count": 0}
    if not os.path.exists(SEINE_FILE):
        return stats
    try:
        with open(SEINE_FILE, "r", encoding="utf-8") as fh:
            first = fh.read(1)
            if first == "{":
                return stats
            fh.seek(0)
            reader = csv.DictReader(fh, delimiter=";")
            vals = []
            for row in reader:
                raw = row.get("resultat_obs")
                if raw is None:
                    continue
                try:
                    vals.append(float(raw) / 1000.0)
                except ValueError:
                    continue
            if vals:
                stats["latest_m"] = round(vals[0], 2)
                stats["mean_m"] = round(sum(vals) / len(vals), 2)
                stats["max_m"] = round(max(vals), 2)
                stats["count"] = len(vals)
    except OSError:
        pass
    return stats


PPRI_ZONES: list[dict[str, Any]] = []
PLUVIAL_ZONES: list[dict[str, Any]] = []
RAINFALL_STATS: dict[str, float] = {}
SEINE_STATS: dict[str, float] = {}


def base_level_from_zonage(zonage: str | None) -> str:
    if not zonage:
        return "Low"
    for key in sorted(ZONAGE_RISK.keys(), key=len, reverse=True):
        if zonage == key or zonage.startswith(key):
            return ZONAGE_RISK[key]
    return "Low"


def zonage_base_score(zonage: str | None) -> float:
    if not zonage:
        return 0.0
    for key in sorted(ZONAGE_BASE_SCORE.keys(), key=len, reverse=True):
        if zonage == key or zonage.startswith(key):
            return ZONAGE_BASE_SCORE[key]
    return 10.0


def find_ppri_match(lon: float, lat: float) -> tuple[dict[str, Any] | None, float]:
    matches: list[dict[str, Any]] = []
    min_dist = float("inf")
    for zone in PPRI_ZONES:
        min_lon, min_lat, max_lon, max_lat = zone["bbox"]
        if min_lon <= lon <= max_lon and min_lat <= lat <= max_lat:
            if point_in_polygon(lon, lat, zone["geometry"]):
                matches.append(zone)
        cx, cy = zone["centroid"]
        if cx != 0.0 and cy != 0.0:
            d = haversine_m(lon, lat, cx, cy)
            if d < min_dist:
                min_dist = d
    if matches:
        best = max(matches, key=lambda z: zonage_base_score(z["zonage"]))
        return best, 0.0
    return None, min_dist


def find_pluvial_threshold(lon: float, lat: float) -> tuple[float, str | None]:
    for pz in PLUVIAL_ZONES:
        if point_in_polygon(lon, lat, pz["geometry"]):
            return pz["threshold_mm"], pz["type"]
    return 16.0, None


def compute_risk_percentage(
    rainfall_mm: float,
    zonage: str | None,
    nearest_ppri_m: float,
    pluvial_threshold_mm: float,
    hist_max_mm: float,
    seine_level_m: float,
) -> float:
    if zonage is not None:
        fluvial_score = zonage_base_score(zonage)
    elif nearest_ppri_m <= 200:
        fluvial_score = 16.0
    elif nearest_ppri_m <= 500:
        fluvial_score = 8.0
    elif nearest_ppri_m <= 1000:
        fluvial_score = 3.0
    else:
        fluvial_score = 0.0

    # Seine Austerlitz stage adjustment: normal ~1.0m, >2.0m adds fluvial pressure
    if seine_level_m > 1.8 and (zonage is not None or nearest_ppri_m <= 500):
        fluvial_score = min(56.0, fluvial_score + min((seine_level_m - 1.8) * 4.0, 8.0))

    if rainfall_mm <= 0:
        rain_score = 0.0
    else:
        excess = max(0.0, rainfall_mm - pluvial_threshold_mm)
        norm_hist = min(rainfall_mm / max(hist_max_mm, 1.0), 3.0)
        rain_score = min(
            44.0,
            14.0 * math.log1p(rainfall_mm / 18.0) + min(excess / 14.0, 10.0) + norm_hist * 1.5,
        )

    return round(max(1.0, min(fluvial_score + rain_score, 99.0)), 1)


def level_from_percentage(pct: float) -> str:
    if pct >= 65.0:
        return "High"
    if pct >= 35.0:
        return "Moderate"
    return "Low"


def estimate_depth_m(rainfall_mm: float, level: str, zonage: str | None, nearest_ppri_m: float) -> float:
    if rainfall_mm <= 2:
        return 0.0
    zone_mult = 1.4 if zonage in ("BSH", "BCH") else (1.0 if zonage else (0.6 if nearest_ppri_m < 400 else 0.3))
    base = {"Low": 0.06, "Moderate": 0.22, "High": 0.55}[level]
    depth = base * zone_mult * (0.4 + min(rainfall_mm / 80.0, 2.0))
    return round(min(depth, 3.0), 2)


def estimate_impact_hours(rainfall_mm: float, level: str, nearest_ppri_m: float) -> float:
    base = {"Low": 8.0, "Moderate": 4.0, "High": 1.5}[level]
    dist_delay = min(nearest_ppri_m / 600.0, 3.0)
    rain_accel = max(0.0, 1.5 - rainfall_mm / 100.0)
    return round(max(0.5, base + dist_delay + rain_accel), 1)


def estimate_affected_area_km2(level: str, zone_area_m2: float, rainfall_mm: float) -> float:
    zone_km2 = zone_area_m2 / 1e6 if zone_area_m2 > 1000.0 else 0.08 + (rainfall_mm / 200.0) * 0.45
    multiplier = {"Low": 0.4, "Moderate": 0.85, "High": 1.6}[level]
    return round(max(zone_km2 * multiplier, 0.05), 2)


def heatmap_points(
    lat: float,
    lng: float,
    level: str,
    pct: float,
    count: int = 28,
) -> list[dict[str, float]]:
    rng = random.Random(int((lat * 10000 + lng * 10000) * 100))
    spread = {"Low": 0.0025, "Moderate": 0.0055, "High": 0.009}[level]
    peak = max(0.18, min(0.95, pct / 100.0))
    points = []

    nearby_centroids = []
    for zone in PPRI_ZONES:
        cx, cy = zone["centroid"]
        if cx and cy and abs(cy - lat) < 0.015 and abs(cx - lng) < 0.02:
            nearby_centroids.append((cy, cx, zonage_base_score(zone["zonage"]) / 55.0))

    for i in range(count):
        if nearby_centroids and i % 3 == 0:
            cy, cx, w = nearby_centroids[i % len(nearby_centroids)]
            plat = cy + rng.uniform(-0.002, 0.002)
            plng = cx + rng.uniform(-0.002, 0.002)
            inten = min(0.95, peak * (0.55 + 0.45 * w))
        else:
            angle = rng.uniform(0, 2 * math.pi)
            dist = rng.uniform(0.1, 1.0) * spread
            plat = lat + math.sin(angle) * dist * 0.75
            plng = lng + math.cos(angle) * dist
            decay = 1.0 - (dist / spread) * 0.55
            inten = peak * decay * rng.uniform(0.75, 1.05)

        points.append(
            {
                "lat": round(plat, 6),
                "lng": round(plng, 6),
                "intensity": round(max(0.12, min(0.98, inten)), 2),
            }
        )
    points.append({"lat": lat, "lng": lng, "intensity": round(peak, 2)})
    return points


def recommendations(
    level: str,
    rainfall_mm: float,
    zonage: str | None,
    nearest_ppri_m: float,
    pluvial_threshold_mm: float,
    hist_max_mm: float,
    seine_level_m: float,
) -> list[str]:
    recs = []
    if level == "High":
        recs.append("High flood exposure: prepare emergency supplies and avoid underground/low-lying areas.")
        recs.append("Avoid travel near Seine riverbanks and underpasses; expect road closures.")
    elif level == "Moderate":
        recs.append("Moderate flood risk: monitor Vigicrues & local weather alerts closely.")
        recs.append("Avoid low-lying streets and basement parking during peak runoff.")
    else:
        recs.append("Low flood risk at this location; standard drainage precautions are sufficient.")

    if zonage:
        recs.append(f"Location lies inside Paris PPRI flood zone {zonage} (Seine Austerlitz stage: {seine_level_m:.2f} m).")
    elif nearest_ppri_m <= 400:
        recs.append(f"Location is ~{int(nearest_ppri_m)} m from the nearest PPRI flood zone (Seine stage: {seine_level_m:.2f} m).")
    else:
        recs.append(f"Outside PPRI fluvial zones; current Seine Austerlitz stage is {seine_level_m:.2f} m.")

    if rainfall_mm > hist_max_mm:
        recs.append(
            f"Input ({rainfall_mm:.0f} mm) exceeds the 2000–2025 Paris daily max ({hist_max_mm:.1f} mm) and {pluvial_threshold_mm:.0f} mm local retention."
        )
    elif rainfall_mm > pluvial_threshold_mm:
        recs.append(
            f"Rainfall ({rainfall_mm:.0f} mm) exceeds local pluvial retention ({pluvial_threshold_mm:.0f} mm); localized surface runoff possible."
        )
    return recs


def _read_history() -> list[dict[str, Any]]:
    if not os.path.exists(HISTORY_FILE):
        return []
    try:
        with open(HISTORY_FILE, "r", encoding="utf-8") as fh:
            data = json.load(fh)
            return data if isinstance(data, list) else []
    except (OSError, json.JSONDecodeError):
        return []


def _append_history(entry: dict[str, Any]) -> None:
    items = _read_history()
    items.insert(0, entry)
    try:
        with open(HISTORY_FILE, "w", encoding="utf-8") as fh:
            json.dump(items[:20], fh, indent=2)
    except OSError:
        pass


app = FastAPI(title="FloodGuard API", version="1.2.0")

cors_raw = os.getenv("CORS_ORIGINS", "http://localhost:3000")
cors_origins = [o.strip() for o in cors_raw.split(",") if o.strip()]

app.add_middleware(GZipMiddleware, minimum_size=1000)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials="*" not in cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "ppri_zones": len(PPRI_ZONES),
        "pluvial_zones": len(PLUVIAL_ZONES),
        "seine_level_m": SEINE_STATS.get("latest_m"),
    }


class AnalyzeRequest(BaseModel):
    location: str = Field(..., description="Area or city name")
    lat: float = Field(..., description="Latitude")
    lng: float = Field(..., description="Longitude")
    rainfall_mm: float = Field(0.0, description="Rainfall in mm")


class AnalyzeResponse(BaseModel):
    location: str
    lat: float
    lng: float
    rainfall_mm: float
    risk_percentage: float
    risk_level: str
    estimated_depth_m: float
    impact_time_hours: float
    affected_area_km2: float
    zonage: str | None
    heatmap_points: list[dict[str, float]]
    recommendations: list[str]


@app.on_event("startup")
def _startup() -> None:
    global PPRI_ZONES, PLUVIAL_ZONES, RAINFALL_STATS, SEINE_STATS
    PPRI_ZONES = load_ppri_zones()
    PLUVIAL_ZONES = load_pluvial_zones()
    RAINFALL_STATS = load_rainfall_stats()
    SEINE_STATS = load_seine_stats()


@app.get("/api/locations")
def get_locations(q: str | None = Query(default=None, description="Optional search query")) -> dict[str, Any]:
    """Return Paris landmarks, PPRI zones, and optional Nominatim street search."""
    areas: list[dict[str, Any]] = list(PARIS_PLACES)

    if q and len(q.strip()) >= 3:
        query_str = q.strip()
        # Query OpenStreetMap Nominatim bounded to Paris bbox
        try:
            params = urllib.parse.urlencode(
                {
                    "q": f"{query_str}, Paris, France",
                    "format": "json",
                    "limit": 6,
                    "viewbox": f"{PARIS_BBOX['lon_min']},{PARIS_BBOX['lat_max']},{PARIS_BBOX['lon_max']},{PARIS_BBOX['lat_min']}",
                    "bounded": 1,
                }
            )
            req = urllib.request.Request(
                f"https://nominatim.openstreetmap.org/search?{params}",
                headers={"User-Agent": "FloodGuard/1.2"},
            )
            with urllib.request.urlopen(req, timeout=3) as resp:
                nom_results = json.loads(resp.read().decode("utf-8"))
                for item in nom_results:
                    areas.insert(
                        0,
                        {
                            "name": item.get("display_name", "").split(",")[0] or query_str,
                            "area": item.get("type", "Paris").replace("_", " ").title(),
                            "lat": float(item["lat"]),
                            "lng": float(item["lon"]),
                        },
                    )
        except Exception:
            pass

    seen = set()
    unique_areas = []
    for a in areas:
        key = (round(a["lat"], 4), round(a["lng"], 4), a["name"])
        if key not in seen:
            seen.add(key)
            unique_areas.append(a)

    for zone in PPRI_ZONES[:30]:
        c = zone["centroid"]
        unique_areas.append(
            {
                "name": "Paris",
                "area": f"PPRI Zone {zone['zonage'] or 'unknown'}",
                "lat": c[1],
                "lng": c[0],
            }
        )

    return {
        "bbox": PARIS_BBOX,
        "center": {"lat": 48.8566, "lng": 2.3522},
        "areas": unique_areas[:60],
        "total_zones": len(PPRI_ZONES),
    }


@app.get("/api/zone-info")
def get_zone_info(lat: float = Query(...), lng: float = Query(...)) -> dict[str, Any]:
    """Return live PPRI zone, distance to nearest PPRI, and pluvial drainage threshold."""
    matching, nearest_ppri_m = find_ppri_match(lng, lat)
    zonage = matching["zonage"] if matching else None
    pluvial_mm, pluvial_type = find_pluvial_threshold(lng, lat)
    return {
        "lat": lat,
        "lng": lng,
        "zonage": zonage,
        "base_risk": base_level_from_zonage(zonage) if zonage else "Outside PPRI",
        "nearest_ppri_m": round(nearest_ppri_m, 0) if nearest_ppri_m < float("inf") else None,
        "pluvial_threshold_mm": pluvial_mm,
        "pluvial_type": pluvial_type,
        "seine_level_m": SEINE_STATS.get("latest_m", 0.94),
    }


@app.get("/api/weather/paris")
def get_paris_weather() -> dict[str, Any]:
    """Fetch today's Paris rainfall forecast from Open-Meteo (with CSV fallback)."""
    try:
        url = (
            "https://api.open-meteo.com/v1/forecast"
            "?latitude=48.8566&longitude=2.3522"
            "&current=precipitation,rain&daily=precipitation_sum"
            "&timezone=Europe%2FParis&forecast_days=1"
        )
        req = urllib.request.Request(url, headers={"User-Agent": "FloodGuard/1.2"})
        with urllib.request.urlopen(req, timeout=4) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
            daily = (payload.get("daily") or {}).get("precipitation_sum") or [0.0]
            current = (payload.get("current") or {}).get("precipitation", 0.0)
            rainfall_mm = round(float(max(daily[0] or 0.0, current or 0.0)), 1)
            return {
                "rainfall_mm": rainfall_mm,
                "source": "Open-Meteo Live Forecast",
                "seine_level_m": SEINE_STATS.get("latest_m", 0.94),
            }
    except Exception:
        return {
            "rainfall_mm": round(RAINFALL_STATS.get("p95_daily_mm", 12.3), 1),
            "source": "Historical Paris P95 Fallback",
            "seine_level_m": SEINE_STATS.get("latest_m", 0.94),
        }


@app.get("/api/history")
def get_history() -> dict[str, Any]:
    return {"items": _read_history()}


@app.delete("/api/history")
def clear_history() -> dict[str, Any]:
    if os.path.exists(HISTORY_FILE):
        try:
            os.remove(HISTORY_FILE)
        except OSError:
            pass
    return {"ok": True}


def _simplify_ring(ring: list[list[float]], max_points: int = 24) -> list[list[float]]:
    if len(ring) <= max_points:
        return ring
    step = len(ring) / max_points
    simplified = [ring[int(i * step)] for i in range(max_points)]
    if simplified[0] != ring[0]:
        simplified.insert(0, ring[0])
    if simplified[-1] != ring[-1]:
        simplified.append(ring[-1])
    return simplified


def _simplify_geometry(geometry: dict[str, Any]) -> dict[str, Any]:
    gtype = geometry.get("type")
    coords = geometry.get("coordinates", [])
    if gtype == "Polygon":
        return {"type": "Polygon", "coordinates": [_simplify_ring(r) for r in coords]}
    if gtype == "MultiPolygon":
        return {
            "type": "MultiPolygon",
            "coordinates": [[_simplify_ring(r) for r in poly] for poly in coords],
        }
    return geometry


_FLOOD_ZONES_CACHE: dict[str, Any] | None = None


@app.get("/api/flood-zones")
def get_flood_zones() -> dict[str, Any]:
    global _FLOOD_ZONES_CACHE
    if _FLOOD_ZONES_CACHE is not None:
        return _FLOOD_ZONES_CACHE

    features = []
    for zone in PPRI_ZONES:
        features.append(
            {
                "type": "Feature",
                "properties": {
                    "zonage": zone["zonage"],
                    "risk_level": base_level_from_zonage(zone["zonage"]),
                    "area_m2": zone["area_m2"],
                },
                "geometry": _simplify_geometry(zone["geometry"]),
            }
        )
    _FLOOD_ZONES_CACHE = {"type": "FeatureCollection", "features": features}
    return _FLOOD_ZONES_CACHE


@app.post("/api/analyze-flood", response_model=AnalyzeResponse)
def analyze_flood(req: AnalyzeRequest) -> AnalyzeResponse:
    matching, nearest_ppri_m = find_ppri_match(req.lng, req.lat)
    zonage = matching["zonage"] if matching else None
    pluvial_threshold_mm, _ = find_pluvial_threshold(req.lng, req.lat)
    hist_max = RAINFALL_STATS.get("max_daily_mm", 54.6)
    seine_m = SEINE_STATS.get("latest_m", 0.94)

    pct = compute_risk_percentage(
        rainfall_mm=req.rainfall_mm,
        zonage=zonage,
        nearest_ppri_m=nearest_ppri_m,
        pluvial_threshold_mm=pluvial_threshold_mm,
        hist_max_mm=hist_max,
        seine_level_m=seine_m,
    )
    level = level_from_percentage(pct)

    zone_area = matching["area_m2"] if matching else 0.0
    depth = estimate_depth_m(req.rainfall_mm, level, zonage, nearest_ppri_m)
    impact = estimate_impact_hours(req.rainfall_mm, level, nearest_ppri_m)
    area = estimate_affected_area_km2(level, zone_area, req.rainfall_mm)

    res = AnalyzeResponse(
        location=req.location,
        lat=req.lat,
        lng=req.lng,
        rainfall_mm=req.rainfall_mm,
        risk_percentage=pct,
        risk_level=level,
        estimated_depth_m=depth,
        impact_time_hours=impact,
        affected_area_km2=area,
        zonage=zonage,
        heatmap_points=heatmap_points(req.lat, req.lng, level, pct),
        recommendations=recommendations(
            level,
            req.rainfall_mm,
            zonage,
            nearest_ppri_m,
            pluvial_threshold_mm,
            hist_max,
            seine_m,
        ),
    )

    _append_history(
        {
            "id": int(time.time() * 1000),
            "timestamp": time.strftime("%Y-%m-%d %H:%M"),
            "location": res.location,
            "lat": res.lat,
            "lng": res.lng,
            "rainfall_mm": res.rainfall_mm,
            "risk_percentage": res.risk_percentage,
            "risk_level": res.risk_level,
            "zonage": res.zonage,
        }
    )

    return res
