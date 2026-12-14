import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";

/**
 * Typed client for the FloodGuard FastAPI backend.
 * Base URL can be overridden with NEXT_PUBLIC_API_URL (defaults to localhost:8000).
 */

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:8000";

export type RiskLevel = "Low" | "Moderate" | "High";

export interface HeatmapPoint {
  lat: number;
  lng: number;
  intensity: number; // 0..1
}

export interface AnalyzeRequest {
  location: string;
  lat: number;
  lng: number;
  rainfall_mm: number;
}

export interface AnalyzeResponse {
  location: string;
  lat: number;
  lng: number;
  rainfall_mm: number;
  risk_percentage: number;
  risk_level: RiskLevel;
  estimated_depth_m: number;
  impact_time_hours: number;
  affected_area_km2: number;
  zonage: string | null;
  heatmap_points: HeatmapPoint[];
  recommendations: string[];
}

export interface LocationArea {
  name: string;
  area: string;
  lat: number;
  lng: number;
}

export interface LocationsResponse {
  bbox: { lon_min: number; lon_max: number; lat_min: number; lat_max: number };
  center: { lat: number; lng: number };
  areas: LocationArea[];
  total_zones: number;
}

export interface ZoneInfoResponse {
  lat: number;
  lng: number;
  zonage: string | null;
  base_risk: string;
  nearest_ppri_m: number | null;
  pluvial_threshold_mm: number;
  pluvial_type: string | null;
  seine_level_m: number;
}

export interface WeatherResponse {
  rainfall_mm: number;
  source: string;
  seine_level_m: number;
}

export interface HistoryItem {
  id: number;
  timestamp: string;
  location: string;
  lat: number;
  lng: number;
  rainfall_mm: number;
  risk_percentage: number;
  risk_level: RiskLevel;
  zonage: string | null;
}

export interface FloodZoneProperties {
  zonage: string | null;
  risk_level: RiskLevel;
  area_m2: number;
}

export type FloodZonesGeoJSON = FeatureCollection<Polygon | MultiPolygon, FloodZoneProperties>;

/** POST /api/analyze-flood */
export async function analyzeFlood(req: AnalyzeRequest): Promise<AnalyzeResponse> {
  const res = await fetch(`${API_BASE}/api/analyze-flood`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    throw new Error(`Flood analysis failed (HTTP ${res.status})`);
  }
  return (await res.json()) as AnalyzeResponse;
}

/** GET /api/locations */
export async function getLocations(query?: string): Promise<LocationsResponse> {
  const qs = query?.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
  const res = await fetch(`${API_BASE}/api/locations${qs}`);
  if (!res.ok) {
    throw new Error(`Failed to load locations (HTTP ${res.status})`);
  }
  return (await res.json()) as LocationsResponse;
}

/** GET /api/zone-info */
export async function getZoneInfo(lat: number, lng: number): Promise<ZoneInfoResponse> {
  const res = await fetch(`${API_BASE}/api/zone-info?lat=${lat}&lng=${lng}`);
  if (!res.ok) {
    throw new Error(`Failed to load zone info (HTTP ${res.status})`);
  }
  return (await res.json()) as ZoneInfoResponse;
}

/** GET /api/weather/paris */
export async function getParisWeather(): Promise<WeatherResponse> {
  const res = await fetch(`${API_BASE}/api/weather/paris`);
  if (!res.ok) {
    throw new Error(`Failed to load weather (HTTP ${res.status})`);
  }
  return (await res.json()) as WeatherResponse;
}

/** GET /api/history */
export async function getHistory(): Promise<{ items: HistoryItem[] }> {
  const res = await fetch(`${API_BASE}/api/history`);
  if (!res.ok) {
    throw new Error(`Failed to load history (HTTP ${res.status})`);
  }
  return (await res.json()) as { items: HistoryItem[] };
}

/** DELETE /api/history */
export async function clearHistory(): Promise<void> {
  await fetch(`${API_BASE}/api/history`, { method: "DELETE" });
}

/** GET /api/flood-zones */
export async function getFloodZones(): Promise<FloodZonesGeoJSON> {
  const res = await fetch(`${API_BASE}/api/flood-zones`);
  if (!res.ok) {
    throw new Error(`Failed to load flood zones (HTTP ${res.status})`);
  }
  return (await res.json()) as FloodZonesGeoJSON;
}

/**
 * Search locations returned by the backend by free text.
 * Matches against place names, area/zonage codes, and coordinate labels.
 */
export function searchAreas(areas: LocationArea[], query: string, limit = 8): LocationArea[] {
  const q = query.trim().toLowerCase();
  if (!q) return areas.slice(0, limit);
  const tokens = q.split(/\s+/);
  return areas
    .filter((a) => {
      const haystack = `${a.name} ${a.area} ${a.lat.toFixed(3)},${a.lng.toFixed(3)}`.toLowerCase();
      return tokens.every((tok) => haystack.includes(tok));
    })
    .slice(0, limit);
}
