"use client";

import dynamic from "next/dynamic";
import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Search,
  LocateFixed,
  MapPin,
  AlertTriangle,
  Loader2,
  WifiOff,
  History,
} from "lucide-react";
import { WaterInputPanel, LayerSwitcher } from "@/components/WaterInputPanel";
import { GlassCard } from "@/components/GlassCard";
import type { BaseLayerKey } from "@/components/FloodMap";
import {
  analyzeFlood,
  getLocations,
  getFloodZones,
  getZoneInfo,
  getParisWeather,
  getHistory,
  searchAreas,
  type LocationArea,
  type FloodZonesGeoJSON,
  type ZoneInfoResponse,
  type HistoryItem,
} from "@/lib/api";
import { useAnalysis } from "@/context/AnalysisContext";

const FloodMap = dynamic(() => import("@/components/FloodMap"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-[#0e1e35] rounded-2xl overflow-hidden">
      <div className="text-[#94b3d1] animate-pulse">Loading map…</div>
    </div>
  ),
});

export default function MapPage() {
  const router = useRouter();
  const { analysis, setAnalysis, layersOpen, setLayersOpen } = useAnalysis();

  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [areas, setAreas] = useState<LocationArea[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [layer, setLayer] = useState<BaseLayerKey>("satellite");
  const [floodGeoJson, setFloodGeoJson] = useState<FloodZonesGeoJSON | null>(null);
  const [floodZonesLoading, setFloodZonesLoading] = useState(false);
  const [floodZonesError, setFloodZonesError] = useState<string | null>(null);

  const [position, setPosition] = useState<[number, number]>([48.8566, 2.3522]);
  const [rainfall, setRainfall] = useState(100);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [locationName, setLocationName] = useState("Paris, France");

  const [zoneInfo, setZoneInfo] = useState<ZoneInfoResponse | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const searchRef = useRef<HTMLDivElement>(null);

  // Load initial searchable places and recent history
  useEffect(() => {
    let cancelled = false;
    getLocations()
      .then((data) => {
        if (!cancelled) setAreas(data.areas);
      })
      .catch(() => {
        if (!cancelled)
          setSearchError("Location service unavailable — click the map to pick a point.");
      });
    getHistory()
      .then((data) => {
        if (!cancelled) setHistory(data.items.slice(0, 3));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced Nominatim street/place search when query >= 3 chars
  useEffect(() => {
    const q = search.trim();
    if (q.length < 3) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      getLocations(q)
        .then((data) => {
          if (!cancelled) setAreas(data.areas);
        })
        .catch(() => {});
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search]);

  // Live PPRI + pluvial zone info for the selected coordinates
  useEffect(() => {
    let cancelled = false;
    getZoneInfo(position[0], position[1])
      .then((info) => {
        if (!cancelled) setZoneInfo(info);
      })
      .catch(() => {
        if (!cancelled) setZoneInfo(null);
      });
    return () => {
      cancelled = true;
    };
  }, [position]);

  // Close the search dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Fetch real PPRI flood zones when the Flood Zones layer is first shown
  useEffect(() => {
    if (layer !== "flood" || floodGeoJson || floodZonesLoading) return;
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setFloodZonesLoading(true);
      setFloodZonesError(null);
      try {
        const data = await getFloodZones();
        if (!cancelled) setFloodGeoJson(data);
      } catch {
        if (!cancelled) setFloodZonesError("Could not load flood zones from the server.");
      } finally {
        if (!cancelled) setFloodZonesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layer]);

  const results = searchAreas(areas, search);

  const selectArea = (area: LocationArea) => {
    setPosition([area.lat, area.lng]);
    setLocationName(`${area.name} (${area.area})`);
    setSearch("");
    setSearchOpen(false);
    setAnalyzeError(null);
  };

  const handlePosition = useCallback(
    (lat: number, lng: number) => {
      setPosition([lat, lng]);
      setLocationName(`Paris, France (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
      setAnalyzeError(null);
      if (analysis) setAnalysis(null);
    },
    [analysis, setAnalysis],
  );

  const handleUseLiveWeather = async () => {
    setWeatherLoading(true);
    try {
      const w = await getParisWeather();
      setRainfall(Math.min(200, Math.max(0, Math.round(w.rainfall_mm))));
    } catch {
      /* ignore if backend unavailable */
    } finally {
      setWeatherLoading(false);
    }
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setAnalyzeError(null);
    try {
      const result = await analyzeFlood({
        location: locationName,
        lat: position[0],
        lng: position[1],
        rainfall_mm: rainfall,
      });
      setAnalysis(result);
      const qs = new URLSearchParams({
        lat: result.lat.toString(),
        lng: result.lng.toString(),
        rainfall: result.rainfall_mm.toString(),
        location: result.location,
        layer,
      });
      router.push(`/dashboard/results?${qs.toString()}`);
    } catch (err) {
      setAnalyzeError(
        err instanceof Error
          ? `${err.message}. Is the FloodGuard backend running on port 8000?`
          : "Flood analysis failed. Please try again.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <>
      {/* SEARCH BAR ROW — spans both columns on top */}
      <div className="lg:col-span-2 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0a1a33]/80 border border-white/15 text-sm text-[#cbd5e1] hover:text-white hover:border-[#38bdf8]/50 transition flex-shrink-0 cursor-pointer"
        >
          <ArrowLeft size={15} />
          Back
        </button>

        <div className="flex-1 relative" ref={searchRef}>
          <Search
            size={17}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7ea4d0] z-10"
          />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            placeholder="Search Paris landmarks, neighborhoods, or streets..."
            className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#0a1a33]/80 border border-white/15 text-sm text-white placeholder-[#7ea4d0] focus:outline-none focus:border-[#38bdf8] focus:ring-1 focus:ring-[#38bdf8] transition"
            aria-label="Search for a location"
          />
          {searchOpen && (
            <div className="absolute top-full left-0 right-0 mt-2 z-[700] glass-strong rounded-2xl overflow-hidden max-h-72 overflow-y-auto">
              {searchError ? (
                <div className="px-4 py-3 text-xs text-[#f5c86b] flex items-center gap-2">
                  <WifiOff size={14} />
                  {searchError}
                </div>
              ) : results.length === 0 ? (
                <div className="px-4 py-3 text-xs text-[#94b3d1]">
                  No matching areas. Click on the map to select a point directly.
                </div>
              ) : (
                results.map((area, i) => (
                  <button
                    key={`${area.lat}-${area.lng}-${i}`}
                    onClick={() => selectArea(area)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-white/10 transition cursor-pointer"
                  >
                    <MapPin size={16} className="text-[#38bdf8] flex-shrink-0" />
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm text-white truncate">
                        {area.name} — {area.area}
                      </span>
                      <span className="block text-xs text-[#94b3d1]">
                        {area.lat.toFixed(4)}, {area.lng.toFixed(4)}
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            if ("geolocation" in navigator) {
              navigator.geolocation.getCurrentPosition(
                (pos) => {
                  setPosition([pos.coords.latitude, pos.coords.longitude]);
                  setLocationName(
                    `Your location (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`,
                  );
                },
                () => {
                  setPosition([48.8566, 2.3522]);
                  setLocationName("Paris, France");
                },
              );
            } else {
              setPosition([48.8566, 2.3522]);
              setLocationName("Paris, France");
            }
          }}
          className="w-10 h-10 rounded-full bg-[#0a1a33]/80 border border-white/15 flex items-center justify-center text-[#7dd3fc] hover:bg-white/10 hover:border-[#38bdf8] transition flex-shrink-0 cursor-pointer"
          title="Use my location"
          aria-label="Use my location"
        >
          <LocateFixed size={18} />
        </button>
      </div>

      {/* MAP COLUMN */}
      <div className="relative col-span-2 lg:col-span-1">
        <div className="relative h-[480px] lg:h-[540px] overflow-hidden rounded-2xl border border-white/15 glass !p-0">
          <FloodMap
            position={position}
            layer={layer}
            onPositionChange={handlePosition}
            showFloodZones={layer === "flood"}
            floodGeoJson={floodGeoJson}
            heatmapPoints={analysis?.heatmap_points ?? null}
            riskLevel={analysis?.risk_level ?? null}
            showSelectedArea
          />

          <LayerSwitcher
            value={layer}
            onChange={(k) => setLayer(k as BaseLayerKey)}
            open={layersOpen}
            onToggle={() => setLayersOpen(false)}
          />

          {/* Flood zones loading / error badges */}
          {layer === "flood" && floodZonesLoading && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[600] flex items-center gap-2 px-4 py-2 rounded-full glass-strong text-xs text-white">
              <Loader2 size={14} className="animate-spin text-[#38bdf8]" />
              Loading flood zones…
            </div>
          )}
          {layer === "flood" && floodZonesError && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[600] flex items-center gap-2 px-4 py-2 rounded-full bg-[#ff4d6d]/15 border border-[#ff4d6d]/40 text-xs text-[#ffb3c1]">
              <AlertTriangle size={14} />
              {floodZonesError}
            </div>
          )}

          {/* Heatmap preview badge */}
          {analysis && (
            <div className="absolute top-3 right-3 z-[600] px-3 py-1.5 rounded-full glass-strong text-xs text-white flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full"
                style={{
                  background:
                    analysis.risk_level === "High"
                      ? "#ff4d6d"
                      : analysis.risk_level === "Moderate"
                        ? "#f5a623"
                        : "#38bdf8",
                }}
              />
              {analysis.risk_level} risk · {Math.round(analysis.risk_percentage)}%
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="flex flex-col gap-3 col-span-2 lg:col-span-1">
        {analyzeError && (
          <div className="flex items-start gap-2.5 p-4 rounded-xl bg-[#ff4d6d]/10 border border-[#ff4d6d]/40 text-sm text-[#ffb3c1]">
            <AlertTriangle size={18} className="flex-shrink-0 mt-0.5" />
            <span>{analyzeError}</span>
          </div>
        )}
        <GlassCard padding="lg" glow={true} className="flex flex-col justify-between">
          <WaterInputPanel
            rainfall={rainfall}
            onRainfallChange={setRainfall}
            location={locationName}
            zoneInfo={zoneInfo}
            onUseLiveWeather={handleUseLiveWeather}
            weatherLoading={weatherLoading}
            onAnalyze={handleAnalyze}
            isAnalyzing={isAnalyzing}
          />
        </GlassCard>

        {history.length > 0 && (
          <div className="rounded-2xl bg-[#0a1a33]/80 border border-white/10 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#7ea4d0] mb-1.5">
              <History size={12} className="text-[#38bdf8]" />
              Recent Analyses
            </div>
            <div className="flex flex-col gap-1">
              {history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    router.push(
                      `/dashboard/results?lat=${item.lat}&lng=${item.lng}&rainfall=${item.rainfall_mm}&location=${encodeURIComponent(item.location)}&layer=${layer}`,
                    )
                  }
                  className="flex items-center justify-between text-xs text-[#cbd5e1] hover:text-white hover:bg-white/5 px-2 py-1 rounded-lg transition cursor-pointer"
                >
                  <span className="truncate max-w-[180px]">{item.location}</span>
                  <span className="text-[#7dd3fc] font-medium whitespace-nowrap">
                    {item.rainfall_mm}mm · {item.risk_level}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
