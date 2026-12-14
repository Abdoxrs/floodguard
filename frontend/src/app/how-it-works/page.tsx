"use client";

import Link from "next/link";
import { GlassCard } from "@/components/GlassCard";
import { PageShell } from "@/components/PageShell";
import {
  ShieldCheck,
  ArrowRight,
  MapPin,
  CloudRain,
  Layers,
  CheckCircle2,
} from "lucide-react";

const steps = [
  {
    n: 1,
    title: "Select a Location",
    desc: "Choose a specific area on the map.",
    icon: MapPin,
    visual:
      "bg-[url('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/13/2817/4151')] bg-cover bg-center",
  },
  {
    n: 2,
    title: "Enter Rainfall Amount",
    desc: "Add the expected rainfall level.",
    icon: CloudRain,
    visual: "bg-gradient-to-br from-[#0c2344] to-[#16427a]",
  },
  {
    n: 3,
    title: "Explore Map Layers",
    desc: "View terrain, elevation and more.",
    icon: Layers,
    visual: "bg-gradient-to-br from-[#1d4ed8]/60 via-[#f59e0b]/40 to-[#ef4444]/60",
  },
  {
    n: 4,
    title: "Get Results",
    desc: "Analyze flood risk and follow our recommendations.",
    icon: CheckCircle2,
    visual: "bg-gradient-to-br from-[#0c2344] to-[#0f3460]",
  },
];

export default function HowItWorksPage() {
  return (
    <PageShell active="how" variant="open">
      <div className="max-w-6xl mx-auto py-4">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-4">
            <span className="hidden sm:block w-24 h-px bg-gradient-to-r from-transparent to-[#38bdf8]/60" />
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
              How It <span className="text-[#38bdf8] text-glow">Works</span>
            </h1>
            <span className="hidden sm:block w-24 h-px bg-gradient-to-l from-transparent to-[#38bdf8]/60" />
          </div>
          <p className="mt-3 text-[#94b3d1] text-sm sm:text-base">
            From map to insights — in just a few simple steps.
          </p>
        </div>

        <div className="relative grid sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-5 mb-10">
          {steps.map((step, i) => (
            <div key={step.n} className="relative flex flex-col">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-gradient-to-b from-[#38bdf8] to-[#0284c7] text-white text-sm font-bold flex items-center justify-center shadow-[0_0_16px_rgba(56,189,248,0.65)] z-10">
                {step.n}
              </div>

              <GlassCard padding="md" glow={true} className="h-full pt-7">
                <div
                  className={`h-28 rounded-xl ${step.visual} relative overflow-hidden border border-white/15 flex items-center justify-center`}
                >
                  <div className="w-12 h-12 rounded-full bg-[#071326]/70 border border-[#38bdf8]/40 flex items-center justify-center backdrop-blur-sm">
                    <step.icon size={24} className="text-[#7dd3fc]" />
                  </div>
                </div>
                <h3 className="mt-4 text-base font-semibold text-white text-center">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm text-[#94b3d1] text-center leading-relaxed">
                  {step.desc}
                </p>
              </GlassCard>

              {i < steps.length - 1 && (
                <ArrowRight
                  size={20}
                  className="absolute -right-3.5 top-1/2 -translate-y-1/2 z-20 text-[#38bdf8] hidden lg:block"
                />
              )}
            </div>
          ))}
        </div>

        <Link
          href="/dashboard/map"
          className="flex items-center justify-center gap-3 py-4 px-6 rounded-2xl border border-[#38bdf8]/35 bg-[#0a1d3a]/80 hover:bg-[#0e274d] transition text-white font-semibold shadow-[0_0_24px_rgba(56,189,248,0.14)]"
        >
          <ShieldCheck size={22} className="text-[#38bdf8]" />
          <span className="w-px h-5 bg-white/15" />
          <span>
            Smarter Decisions.{" "}
            <span className="text-[#38bdf8]">Greater Safety.</span>
          </span>
        </Link>
      </div>
    </PageShell>
  );
}
