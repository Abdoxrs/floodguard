"use client";

import dynamic from "next/dynamic";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  MapPin,
  CloudRain,
  TriangleAlert,
  Lightbulb,
  Waves,
  Clock,
  Home as HomeIcon,
  ShieldCheck,
  CheckCircle2,
  Download,
  RefreshCcw,
  AlertTriangle,
  Check,
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { analyzeFlood, type AnalyzeResponse } from "@/lib/api";
import type { BaseLayerKey } from "@/components/FloodMap";
import { useAnalysis } from "@/context/AnalysisContext";

const FloodMap = dynamic(() => import("@/components/FloodMap"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-[#0e1e35] rounded-2xl overflow-hidden">
      <div className="text-[#94b3d1] animate-pulse">Loading map…</div>
    </div>
  ),
});

const RISK_META = {
  High: {
    color: "#ff4d6d",
    label: "High Risk",
    description:
      "The selected area is highly vulnerable to flooding under the given rainfall.",
    recommendations: [
      "Avoid low-lying areas.",
      "Prepare emergency supplies.",
      "Follow official weather updates.",
    ],
  },
  Moderate: {
    color: "#f5a623",
    label: "Moderate Risk",
    description:
      "This area has moderate flood risk with the expected rainfall.",
    recommendations: [
      "Monitor local alerts closely.",
      "Avoid low-lying streets and underpasses.",
      "Prepare flood barriers if available.",
    ],
  },
  Low: {
    color: "#38bdf8",
    label: "Low Risk",
    description:
      "Low flood risk detected for this area under the given rainfall.",
    recommendations: [
      "Stay informed with local weather updates.",
      "Standard precautions are sufficient.",
    ],
  },
} as const;

type RiskLevel = keyof typeof RISK_META;

function RiskGauge({
  percentage,
  color,
}: {
  percentage: number;
  color: string;
}) {
  const r = 34;
  const C = 2 * Math.PI * r;
  const offset = C - (percentage / 100) * C;
  return (
    <div className="relative w-[92px] h-[92px] flex-shrink-0">
      <svg width="92" height="92" viewBox="0 0 92 92">
        <circle
          cx="46"
          cy="46"
          r={r}
          stroke="#1e3555"
          strokeWidth="8"
          fill="none"
        />
        <circle
          cx="46"
          cy="46"
          r={r}
          stroke={color}
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={offset}
          transform="rotate(-90 46 46)"
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-xl font-bold text-white">
        {Math.round(percentage)}%
      </div>
    </div>
  );
}

export default function ResultsPage() {
  const { analysis: storedAnalysis, setAnalysis, loadStored } = useAnalysis();
  const [stored] = useState(() => loadStored());
  const [data, setData] = useState<AnalyzeResponse | null>(null);
  const [layer, setLayer] = useState<BaseLayerKey>("satellite");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const lat = parseFloat(p.get("lat") || "48.8566");
    const lng = parseFloat(p.get("lng") || "2.3522");
    const rainfall = parseFloat(p.get("rainfall") || "100");
    const location = p.get("location") || "Paris, France";
    const layerParam = (p.get("layer") || "satellite") as BaseLayerKey;

    const matches = (a: AnalyzeResponse | null) =>
      a !== null &&
      Math.abs(a.lat - lat) < 1e-4 &&
      Math.abs(a.lng - lng) < 1e-4 &&
      Math.abs(a.rainfall_mm - rainfall) < 1e-4;

    const cached = matches(storedAnalysis)
      ? storedAnalysis
      : matches(stored)
        ? stored
        : null;
    if (cached) {
      void Promise.resolve().then(() => {
        setData(cached);
        setLayer(layerParam);
        setLoading(false);
      });
      return;
    }

    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setError(null);
      try {
        const result = await analyzeFlood({
          location,
          lat,
          lng,
          rainfall_mm: rainfall,
        });
        if (cancelled) return;
        setAnalysis(result);
        setData(result);
        setLayer(layerParam);
      } catch (err: unknown) {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? `${err.message}. Is the FloodGuard backend running on port 8000?`
            : "Flood analysis failed. Please try again.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempts]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRetry = () => setAttempts((n) => n + 1);

  const handleDownload = async () => {
    if (!data) return;
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();
    const meta = RISK_META[data.risk_level as RiskLevel];
    doc.setFillColor(9, 20, 36);
    doc.rect(0, 0, 210, 297, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text("FLOODGUARD — Flood Risk Report", 14, 20);
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text(`Location: ${data.location || "Paris, France"}`, 14, 32);
    doc.text(`Rainfall Input: ${data.rainfall_mm} mm`, 14, 40);
    doc.text(`Risk Level: ${meta.label} (${data.risk_percentage}%)`, 14, 48);
    doc.text(`Estimated Flood Depth: ${data.estimated_depth_m} m`, 14, 56);
    doc.text(`Expected Impact Time: ${data.impact_time_hours} hours`, 14, 64);
    doc.text(`Affected Area: ~${data.affected_area_km2} km²`, 14, 72);
    doc.text("Recommendations:", 14, 84);
    let y = 92;
    (data.recommendations || meta.recommendations).forEach((rec: string) => {
      doc.text(`• ${rec}`, 18, y);
      y += 8;
    });
    doc.setFontSize(9);
    doc.setTextColor(140, 160, 190);
    doc.text(
      "Generated by FloodGuard — Smarter Flood Management. A Safer Tomorrow.",
      14,
      285,
    );
    doc.save(`floodguard-report-${Date.now()}.pdf`);
  };

  if (error && !data) {
    return (
      <div className="lg:col-span-2 flex items-center justify-center min-h-[500px]">
        <GlassCard
          padding="lg"
          glow={true}
          className="max-w-md text-center border !border-[#ff4d6d]/40"
        >
          <div className="w-14 h-14 rounded-full bg-[#ff4d6d]/15 flex items-center justify-center border border-[#ff4d6d]/40 mx-auto mb-4">
            <AlertTriangle size={26} className="text-[#ff4d6d]" />
          </div>
          <h2 className="text-lg font-bold text-white mb-2">
            Analysis unavailable
          </h2>
          <p className="text-sm text-[#94b3d1] mb-6">{error}</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={handleRetry}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#38bdf8] to-[#0ea5e9] text-sm font-semibold text-[#061224] cursor-pointer"
            >
              <RefreshCcw size={16} />
              Retry
            </button>
            <Link
              href="/dashboard/map"
              className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/20 bg-white/5 text-sm font-medium text-white hover:bg-white/10 transition"
            >
              <ArrowLeft size={16} />
              Back to map
            </Link>
          </div>
        </GlassCard>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="lg:col-span-2 flex items-center justify-center min-h-[500px]">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-[#38bdf8]/30 border-t-[#38bdf8] rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#94b3d1]">Running flood analysis…</p>
        </div>
      </div>
    );
  }

  const meta = RISK_META[data.risk_level as RiskLevel];
  const position: [number, number] = [data.lat, data.lng];

  return (
    <>
      {/* HEADER ROW */}
      <div className="lg:col-span-2 flex flex-wrap items-center gap-3">
        <Link
          href="/dashboard/map"
          className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0a1a33]/80 border border-white/15 text-sm text-[#cbd5e1] hover:text-white hover:border-[#38bdf8]/50 transition"
        >
          <ArrowLeft size={15} /> Back
        </Link>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#38bdf8]/15 flex items-center justify-center border border-[#38bdf8]/50 shadow-[0_0_16px_rgba(56,189,248,0.3)]">
            <Check size={20} className="text-[#38bdf8]" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-white leading-tight">
              Flood Analysis Results
            </h1>
            <p className="text-xs text-[#94b3d1]">
              Based on your selected location and rainfall input:{" "}
              {data.rainfall_mm} mm
            </p>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-3 px-4 py-2 rounded-full bg-[#0a1a33]/80 border border-white/15 text-xs sm:text-sm">
          <span className="flex items-center gap-1.5 text-[#cbd5e1]">
            <MapPin size={15} className="text-[#38bdf8]" />
            {data.location || "Paris, France"}
          </span>
          <span className="w-px h-4 bg-white/15" />
          <span className="flex items-center gap-1.5 text-[#cbd5e1]">
            <CloudRain size={15} className="text-[#38bdf8]" />
            {data.rainfall_mm} mm
          </span>
        </div>
      </div>

      {/* MAP COLUMN */}
      <div className="col-span-2 lg:col-span-1">
        <div className="relative h-[480px] lg:h-[540px] overflow-hidden rounded-2xl border border-white/15">
          <FloodMap
            position={position}
            layer={layer}
            showFloodZones={false}
            heatmapPoints={data.heatmap_points}
            riskLevel={data.risk_level as RiskLevel}
            showSelectedArea={true}
            pinLabel={`${meta.label} Area`}
          />

          {/* Legend */}
          <div className="absolute bottom-14 left-3 z-[500] glass-strong rounded-xl px-3.5 py-2.5 text-xs flex flex-col gap-1.5">
            {(
              [
                ["#ff4d6d", "High Risk"],
                ["#f5a623", "Moderate Risk"],
                ["#7dd3fc", "Low Risk"],
                ["#0284c7", "Safe Zone"],
              ] as const
            ).map(([color, label]) => (
              <div key={label} className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ background: color }}
                />
                <span className="text-white">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="flex flex-col gap-3.5 col-span-2 lg:col-span-1">
        {/* Risk card */}
        <GlassCard
          padding="md"
          glow={true}
          className="flex items-center gap-4 border"
          style={{ borderColor: `${meta.color}55` }}
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <TriangleAlert size={20} style={{ color: meta.color }} />
              <span className="text-xs font-medium text-[#cbd5e1]">
                Flood Risk Level
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-bold" style={{ color: meta.color }}>
              {meta.label}
            </div>
            <p className="text-xs text-[#94b3d1] mt-1.5 leading-relaxed">
              {meta.description}
            </p>
          </div>
          <RiskGauge percentage={data.risk_percentage} color={meta.color} />
        </GlassCard>

        {/* Key Insights */}
        <GlassCard padding="md" glow={false}>
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb size={17} className="text-[#38bdf8]" />
            <span className="text-sm font-semibold text-white">
              Key Insights
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1 space-y-2 text-xs sm:text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[#94b3d1]">
                  <Waves size={14} className="text-[#38bdf8]" /> Estimated Flood Depth
                </span>
                <span className="font-semibold text-white whitespace-nowrap">
                  {data.estimated_depth_m} m
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[#94b3d1]">
                  <Clock size={14} className="text-[#38bdf8]" /> Expected Impact Time
                </span>
                <span className="font-semibold text-white whitespace-nowrap">
                  {data.impact_time_hours} hrs
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[#94b3d1]">
                  <HomeIcon size={14} className="text-[#38bdf8]" /> Affected Area
                </span>
                <span className="font-semibold text-white whitespace-nowrap">
                  ~{data.affected_area_km2} km²
                </span>
              </div>
            </div>
            <div className="hidden sm:block w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 border border-white/10">
              <div className="w-full h-full bg-[url('https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=200&q=80')] bg-cover bg-center" />
            </div>
          </div>
        </GlassCard>

        {/* Recommendations */}
        <GlassCard padding="md" glow={false}>
          <div className="flex items-center gap-2 mb-2.5">
            <ShieldCheck size={17} className="text-[#38bdf8]" />
            <span className="text-sm font-semibold text-white">
              Recommendations
            </span>
          </div>
          <ul className="space-y-2">
            {(data.recommendations?.length
              ? data.recommendations
              : meta.recommendations
            ).map((rec: string, i: number) => (
              <li
                key={i}
                className="flex items-start gap-2 text-xs sm:text-sm text-[#cbd5e1]"
              >
                <CheckCircle2
                  size={15}
                  className="text-[#22c55e] mt-0.5 flex-shrink-0"
                />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </GlassCard>

        {/* Actions */}
        <div className="flex gap-3 mt-auto pt-1">
          <button
            type="button"
            onClick={handleDownload}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-full border border-white/20 bg-[#0a1a33]/80 text-xs sm:text-sm font-medium text-white hover:bg-white/10 hover:border-[#38bdf8]/50 transition cursor-pointer"
          >
            <Download size={15} className="text-[#38bdf8]" />
            Download Report
          </button>
          <Link
            href="/dashboard/map"
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-full bg-gradient-to-r from-[#5eead4] via-[#38bdf8] to-[#0ea5e9] text-xs sm:text-sm font-bold text-[#061224] shadow-[0_0_20px_rgba(56,189,248,0.35)] hover:shadow-[0_0_28px_rgba(56,189,248,0.55)] transition"
          >
            <RefreshCcw size={15} />
            Run New Analysis
          </Link>
        </div>
      </div>
    </>
  );
}
