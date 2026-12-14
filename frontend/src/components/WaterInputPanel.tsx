"use client";

import { useState } from "react";
import {
  Droplet,
  CloudRain,
  Info,
  MapPin,
  ArrowRight,
  ChevronDown,
  X,
  CloudSun,
} from "lucide-react";
import type { ZoneInfoResponse } from "@/lib/api";

interface WaterInputPanelProps {
  rainfall: number;
  onRainfallChange: (value: number) => void;
  location?: string;
  zoneInfo?: ZoneInfoResponse | null;
  onUseLiveWeather?: () => void;
  weatherLoading?: boolean;
  onAnalyze: () => void;
  isAnalyzing?: boolean;
}

export function WaterInputPanel({
  rainfall,
  onRainfallChange,
  location = "Paris, France",
  zoneInfo,
  onUseLiveWeather,
  weatherLoading = false,
  onAnalyze,
  isAnalyzing = false,
}: WaterInputPanelProps) {
  const [unit, setUnit] = useState<"mm" | "cm">("mm");
  const pct = Math.min(100, Math.max(0, (rainfall / 200) * 100));
  const displayValue = unit === "mm" ? rainfall : Number((rainfall / 10).toFixed(1));
  const ticks = unit === "mm" ? [0, 50, 100, 150, 200] : [0, 5, 10, 15, 20];

  const zoneBadge = zoneInfo
    ? zoneInfo.zonage
      ? `PPRI ${zoneInfo.zonage} · ${zoneInfo.base_risk}`
      : zoneInfo.nearest_ppri_m !== null
        ? `Outside PPRI · ${zoneInfo.nearest_ppri_m}m`
        : "Outside PPRI"
    : null;

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#38bdf8]/15 flex items-center justify-center border border-[#38bdf8]/40 shadow-[0_0_20px_rgba(56,189,248,0.28)]">
            <Droplet size={19} className="text-[#38bdf8]" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white leading-tight">
              Water Input
            </h3>
            <p className="text-xs text-[#94b3d1] mt-0.5">
              Enter expected rainfall
            </p>
          </div>
        </div>

        {onUseLiveWeather && (
          <button
            type="button"
            onClick={onUseLiveWeather}
            disabled={weatherLoading}
            title="Load today's Paris rainfall forecast"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#38bdf8]/10 border border-[#38bdf8]/35 text-[11px] font-medium text-[#7dd3fc] hover:bg-[#38bdf8]/20 transition cursor-pointer disabled:opacity-50"
          >
            <CloudSun size={13} />
            {weatherLoading ? "..." : "Live"}
          </button>
        )}
      </div>

      {/* Big number input */}
      <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#0a1a33]/90 border border-white/15 focus-within:border-[#38bdf8]/70 transition">
        <CloudRain size={22} className="text-[#7ea4d0] flex-shrink-0" />
        <input
          type="number"
          value={displayValue}
          onChange={(e) => {
            const raw = Number(e.target.value);
            if (isNaN(raw)) return;
            const mm = unit === "mm" ? raw : Math.round(raw * 10);
            if (mm >= 0 && mm <= 200) onRainfallChange(mm);
          }}
          min={0}
          max={unit === "mm" ? 200 : 20}
          step={unit === "mm" ? 1 : 0.5}
          className="w-24 bg-transparent text-3xl font-bold text-white outline-none"
          aria-label={`Rainfall in ${unit}`}
        />
        <div className="ml-auto flex items-center">
          <button
            type="button"
            onClick={() => setUnit(unit === "mm" ? "cm" : "mm")}
            title="Switch unit (mm / cm)"
            className="px-2.5 py-1 rounded-lg text-sm font-medium text-[#cbd5e1] hover:text-white hover:bg-white/10 flex items-center gap-1 cursor-pointer transition"
          >
            {unit} <ChevronDown size={15} />
          </button>
        </div>
      </div>

      {/* Slider */}
      <div className="space-y-2">
        <input
          type="range"
          min={0}
          max={200}
          step={1}
          value={rainfall}
          onChange={(e) => onRainfallChange(Number(e.target.value))}
          style={{
            background: `linear-gradient(to right, #38bdf8 0%, #38bdf8 ${pct}%, #1e3555 ${pct}%, #1e3555 100%)`,
          }}
          className="w-full h-2 rounded-full appearance-none cursor-pointer accent-[#38bdf8]"
          aria-label="Rainfall slider"
        />
        <div className="flex justify-between text-xs text-[#7ea4d0]">
          {ticks.map((v) => {
            const vMm = unit === "mm" ? v : v * 10;
            return (
              <span
                key={v}
                className={
                  Math.abs(rainfall - vMm) < 12
                    ? "text-[#7dd3fc] font-semibold"
                    : ""
                }
              >
                {v}
              </span>
            );
          })}
        </div>
      </div>

      {/* Selected area + live zone info */}
      <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#0a1a33]/90 border border-white/10">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 text-xs text-[#7dd3fc] font-medium">
            <Info size={13} />
            Selected Area
          </div>
          <div className="flex items-center gap-1.5 text-sm font-semibold text-white mt-1 truncate">
            <MapPin size={14} className="text-[#38bdf8] flex-shrink-0" />
            <span className="truncate">{location}</span>
          </div>
          {zoneBadge && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="px-2 py-0.5 rounded-full bg-[#38bdf8]/15 border border-[#38bdf8]/35 text-[#7dd3fc] font-medium">
                {zoneBadge}
              </span>
              {zoneInfo && (
                <span className="text-[#7ea4d0]">
                  Seine {zoneInfo.seine_level_m.toFixed(2)}m · Drain {zoneInfo.pluvial_threshold_mm}mm
                </span>
              )}
            </div>
          )}
        </div>
        <div className="w-20 h-16 rounded-xl bg-gradient-to-br from-[#1a4a8c] to-[#0e1e35] overflow-hidden relative flex-shrink-0 border border-white/10">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=240&q=80')] bg-cover bg-center" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0a1a33]/40 to-transparent" />
        </div>
      </div>

      {/* CTA */}
      <button
        type="button"
        onClick={onAnalyze}
        disabled={isAnalyzing}
        className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#5eead4] via-[#38bdf8] to-[#0ea5e9] text-[#061224] text-sm font-bold shadow-[0_0_26px_rgba(56,189,248,0.45)] hover:shadow-[0_0_36px_rgba(56,189,248,0.65)] transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        {isAnalyzing ? "Analyzing..." : "Analyze Flood Risk"}
        {!isAnalyzing && <ArrowRight size={17} />}
      </button>
    </div>
  );
}

interface LayerSwitcherProps {
  value: string;
  onChange: (key: string) => void;
  open: boolean;
  onToggle: () => void;
}

const LAYER_ITEMS = [
  {
    key: "standard",
    label: "Standard Map",
    desc: "Normal map view",
    thumb: "bg-gradient-to-br from-[#f1f5f9] via-[#e2e8f0] to-[#cbd5e1]",
  },
  {
    key: "satellite",
    label: "Satellite",
    desc: "Satellite imagery",
    thumb: "bg-gradient-to-br from-[#1e3a2f] via-[#274c3c] to-[#0f2922]",
  },
  {
    key: "terrain",
    label: "Terrain",
    desc: "Elevation & terrain",
    thumb: "bg-gradient-to-br from-[#65a30d] via-[#ca8a04] to-[#78350f]",
  },
  {
    key: "flood",
    label: "Flood Zones",
    desc: "Flood risk areas",
    thumb: "bg-gradient-to-br from-[#0284c7] via-[#0ea5e9] to-[#38bdf8]",
  },
];

export function LayerSwitcher({
  value,
  onChange,
  open,
  onToggle,
}: LayerSwitcherProps) {
  if (!open) return null;
  return (
    <div className="absolute top-3 left-3 z-[550] w-68 glass-strong rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-white">Layers</h4>
        <button
          type="button"
          onClick={onToggle}
          className="text-[#94b3d1] hover:text-white p-1 rounded-lg hover:bg-white/10 transition cursor-pointer"
          aria-label="Close layers"
        >
          <X size={16} />
        </button>
      </div>
      <div className="flex flex-col gap-1.5">
        {LAYER_ITEMS.map((item) => {
          const active = value === item.key;
          return (
            <button
              type="button"
              key={item.key}
              onClick={() => onChange(item.key)}
              className={`flex items-center gap-3 p-2 rounded-xl transition text-left cursor-pointer ${
                active
                  ? "bg-[#38bdf8]/15 border border-[#38bdf8]/50"
                  : "hover:bg-white/5 border border-transparent"
              }`}
            >
              <div
                className={`w-11 h-11 rounded-lg flex-shrink-0 border border-white/15 ${item.thumb}`}
              />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-white">
                  {item.label}
                </div>
                <div className="text-xs text-[#94b3d1]">{item.desc}</div>
              </div>
              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                  active
                    ? "border-[#38bdf8] bg-[#38bdf8]/20"
                    : "border-white/30"
                }`}
              >
                {active && (
                  <div className="w-2.5 h-2.5 rounded-full bg-[#38bdf8]" />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
