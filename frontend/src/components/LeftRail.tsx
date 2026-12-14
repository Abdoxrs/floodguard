"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  MapPin,
  Layers,
  BarChart3,
  Settings as SettingsIcon,
} from "lucide-react";
import { useAnalysis } from "@/context/AnalysisContext";

export function LeftRail() {
  const pathname = usePathname();
  const router = useRouter();
  const { layersOpen, setLayersOpen } = useAnalysis();

  const isMap = pathname.startsWith("/dashboard/map");
  const isResults = pathname.startsWith("/dashboard/results");
  const isSettings = pathname.startsWith("/settings");

  const handleLocationClick = () => {
    setLayersOpen(false);
    if (!isMap) {
      router.push("/dashboard/map");
    }
  };

  const handleLayersClick = () => {
    if (!isMap) {
      setLayersOpen(true);
      router.push("/dashboard/map");
    } else {
      setLayersOpen((prev) => !prev);
    }
  };

  const activeClass =
    "bg-gradient-to-br from-[#38bdf8]/40 to-[#0284c7]/30 border border-[#38bdf8]/60 text-white shadow-[0_0_18px_rgba(56,189,248,0.45)]";
  const idleClass =
    "text-[#7ea4d0] hover:text-white hover:bg-white/5 border border-transparent";

  return (
    <aside className="flex flex-col items-center py-4 px-2.5 border-r border-white/10 bg-[#08162b]/60 w-16 flex-shrink-0 gap-3">
      {/* Location / Map */}
      <button
        type="button"
        onClick={handleLocationClick}
        title="Location"
        aria-label="Location"
        className={`relative w-11 h-11 rounded-xl flex items-center justify-center transition cursor-pointer ${
          isMap && !layersOpen ? activeClass : idleClass
        }`}
      >
        <MapPin size={20} />
      </button>

      {/* Layers toggle */}
      <button
        type="button"
        onClick={handleLayersClick}
        title="Layers"
        aria-label="Layers"
        className={`relative w-11 h-11 rounded-xl flex items-center justify-center transition cursor-pointer ${
          isMap && layersOpen ? activeClass : idleClass
        }`}
      >
        <Layers size={20} />
      </button>

      {/* Analytics / Results */}
      <Link
        href="/dashboard/results"
        title="Analytics"
        aria-label="Analytics"
        className={`relative w-11 h-11 rounded-xl flex items-center justify-center transition ${
          isResults ? activeClass : idleClass
        }`}
      >
        <BarChart3 size={20} />
      </Link>

      {/* Settings */}
      <Link
        href="/settings"
        title="Settings"
        aria-label="Settings"
        className={`relative w-11 h-11 rounded-xl flex items-center justify-center transition ${
          isSettings ? activeClass : idleClass
        }`}
      >
        <SettingsIcon size={20} />
      </Link>
    </aside>
  );
}
