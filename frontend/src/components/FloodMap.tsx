"use client";

import { memo, useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";
import type { FloodZoneProperties, HeatmapPoint } from "@/lib/api";

export type BaseLayerKey = "standard" | "satellite" | "terrain" | "flood";

export const TILE_URLS: Record<BaseLayerKey, string> = {
  standard: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  satellite:
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  terrain: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
  flood:
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
};

export const ATTRIBUTION: Record<BaseLayerKey, string> = {
  standard:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  satellite: "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics",
  terrain: '&copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)',
  flood: "Tiles © Esri — Esri Dark Gray Canvas",
};

const bluePinIcon = new L.Icon({
  iconUrl:
    "data:image/svg+xml;base64," +
    btoa(`
    <svg xmlns='http://www.w3.org/2000/svg' width='32' height='36' viewBox='0 0 32 36'>
      <defs><style>.pin{fill:#38bdf8;filter:drop-shadow(0 0 6px #00d4ff)}</style></defs>
      <path class='pin' d='M16 0C9.4 0 4 6 4 12.4C4 22.2 16 36 16 36s12-13.8 12-23.6C28 6 22.6 0 16 0z'/>
      <circle cx='16' cy='12' r='5.5' fill='#091424'/>
    </svg>`),
  iconSize: [32, 36],
  iconAnchor: [16, 36],
  popupAnchor: [0, -36],
  shadowUrl:
    "data:image/svg+xml;base64," +
    btoa(
      `<svg xmlns='http://www.w3.org/2000/svg' width='30' height='14' viewBox='0 0 30 14'><ellipse cx='15' cy='7' rx='10' ry='3.5' fill='rgba(0,0,0,0.35)'/></svg>`,
    ),
  shadowSize: [30, 14],
  shadowAnchor: [15, 7],
});

interface FloodMapProps {
  position: [number, number];
  layer: BaseLayerKey;
  onPositionChange?: (lat: number, lng: number) => void;
  onMapClick?: (lat: number, lng: number) => void;
  /** When true (and floodGeoJson is provided), render API flood-zone polygons. */
  showFloodZones?: boolean;
  floodGeoJson?: FeatureCollection<Polygon | MultiPolygon, FloodZoneProperties> | null;
  /** Heatmap points returned by POST /api/analyze-flood (rendered as risk blobs). */
  heatmapPoints?: HeatmapPoint[] | null;
  zoom?: number;
  showSelectedArea?: boolean;
  riskLevel?: "High" | "Moderate" | "Low" | null;
  pinLabel?: string;
}

/** Heat color ramp: high intensity = red, mid = orange/yellow, low = blue. */
function heatColor(intensity: number): string {
  if (intensity >= 0.75) return "#ff2d55";
  if (intensity >= 0.55) return "#ff6b35";
  if (intensity >= 0.35) return "#f5a623";
  if (intensity >= 0.18) return "#ffd60a";
  return "#4fb3ff";
}

function FloodMap({
  position,
  layer,
  onPositionChange,
  onMapClick,
  showFloodZones = layer === "flood",
  floodGeoJson,
  heatmapPoints,
  zoom = 13,
  showSelectedArea = true,
  riskLevel,
  pinLabel = "Selected Area",
}: FloodMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const floodLayerRef = useRef<L.GeoJSON | null>(null);
  const heatmapGroupRef = useRef<L.LayerGroup | null>(null);
  const selectionGroupRef = useRef<L.LayerGroup | null>(null);

  const onPositionChangeRef = useRef(onPositionChange);
  const onMapClickRef = useRef(onMapClick);
  useEffect(() => {
    onPositionChangeRef.current = onPositionChange;
    onMapClickRef.current = onMapClick;
  }, [onPositionChange, onMapClick]);

  // 1. Initialize Leaflet map once per mount and tear down cleanly on unmount
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Guard against any leftover Leaflet instance on the DOM node
    const containerWithId = el as HTMLDivElement & { _leaflet_id?: number };
    if (containerWithId._leaflet_id) {
      delete containerWithId._leaflet_id;
    }

    const bounds: [[number, number], [number, number]] = [
      [48.815, 2.224],
      [48.902, 2.47],
    ];

    const map = L.map(el, {
      center: position,
      zoom,
      zoomControl: false,
      attributionControl: false,
      minZoom: 11,
      maxBounds: bounds,
      maxBoundsViscosity: 0.7,
      preferCanvas: true,
    });

    L.control.zoom({ position: "bottomleft" }).addTo(map);

    const tile = L.tileLayer(TILE_URLS[layer], {
      attribution: ATTRIBUTION[layer],
      updateWhenIdle: true,
      updateWhenZooming: false,
      keepBuffer: 4,
    }).addTo(map);

    const floodLayer = L.geoJSON(undefined).addTo(map);
    const heatmapGroup = L.layerGroup().addTo(map);
    const selectionGroup = L.layerGroup().addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      onPositionChangeRef.current?.(e.latlng.lat, e.latlng.lng);
      onMapClickRef.current?.(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;
    tileRef.current = tile;
    floodLayerRef.current = floodLayer;
    heatmapGroupRef.current = heatmapGroup;
    selectionGroupRef.current = selectionGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      floodLayerRef.current = null;
      heatmapGroupRef.current = null;
      selectionGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Update tile layer URL when `layer` changes
  useEffect(() => {
    if (tileRef.current) {
      tileRef.current.setUrl(TILE_URLS[layer]);
    }
  }, [layer]);

  // 3. Smoothly pan to new position when `position` changes
  const isFirstPanRef = useRef(true);
  useEffect(() => {
    if (!mapRef.current) return;
    if (isFirstPanRef.current) {
      isFirstPanRef.current = false;
      return;
    }
    mapRef.current.panTo(position, { animate: true, duration: 0.25 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position[0], position[1]]);

  // 4. Update PPRI flood zones GeoJSON layer
  useEffect(() => {
    const fg = floodLayerRef.current;
    if (!fg) return;
    fg.clearLayers();
    if (!showFloodZones || !floodGeoJson) return;

    const geo = L.geoJSON(floodGeoJson, {
      style: (feature) => {
        const level = feature?.properties?.risk_level || "Low";
        return level === "High"
          ? { weight: 1.5, color: "#ff4d6d", fillColor: "#ff4d6d", fillOpacity: 0.28 }
          : level === "Moderate"
            ? { weight: 1.5, color: "#f5a623", fillColor: "#f5a623", fillOpacity: 0.2 }
            : { weight: 1.5, color: "#00d4ff", fillColor: "#00d4ff", fillOpacity: 0.14 };
      },
      onEachFeature: (feature, layerFeature) => {
        const p = feature.properties as FloodZoneProperties;
        layerFeature.bindTooltip(
          `Zone ${p.zonage ?? "—"} · ${p.risk_level} risk`,
          { sticky: true },
        );
      },
    });
    fg.addLayer(geo);
  }, [showFloodZones, floodGeoJson]);

  // 5. Update heatmap points
  useEffect(() => {
    const group = heatmapGroupRef.current;
    if (!group) return;
    group.clearLayers();
    if (!heatmapPoints || heatmapPoints.length === 0) return;

    heatmapPoints.forEach((pt) => {
      const color = heatColor(pt.intensity);
      L.circleMarker([pt.lat, pt.lng], {
        radius: 6 + pt.intensity * 26,
        fillColor: color,
        fillOpacity: 0.12 + pt.intensity * 0.3,
        color,
        weight: 1,
        opacity: 0.5 + pt.intensity * 0.4,
      }).addTo(group);
    });
  }, [heatmapPoints]);

  // 6. Update selected area rings, pin marker, and permanent tooltip
  useEffect(() => {
    const group = selectionGroupRef.current;
    if (!group) return;
    group.clearLayers();

    const riskColor =
      riskLevel === "High"
        ? "#ff4d6d"
        : riskLevel === "Moderate"
          ? "#f5a623"
          : "#38bdf8";

    if (showSelectedArea) {
      L.circleMarker(position, {
        radius: 34,
        fillColor: riskColor,
        fillOpacity: 0.12,
        color: riskColor,
        weight: 2,
      }).addTo(group);

      L.circleMarker(position, {
        radius: 15,
        fillColor: riskColor,
        fillOpacity: 0.18,
        color: riskColor,
        weight: 1,
      }).addTo(group);
    }

    const marker = L.marker(position, { icon: bluePinIcon }).addTo(group);
    marker.bindTooltip(pinLabel, {
      permanent: true,
      direction: "top",
      offset: [0, -38],
      className:
        "!bg-[#091a32]/90 !text-white !border !border-[#38bdf8]/40 !rounded-lg !px-3 !py-1 !text-xs !font-semibold !shadow-lg",
    });
    marker.bindPopup(
      `<strong>${pinLabel}</strong><br/>Paris, France — ${position[0].toFixed(4)}, ${position[1].toFixed(4)}`,
    );
  }, [position, showSelectedArea, riskLevel, pinLabel]);

  return (
    <div
      ref={containerRef}
      style={{
        height: "100%",
        width: "100%",
        borderRadius: "16px",
        overflow: "hidden",
      }}
    />
  );
}

export default memo(FloodMap);
