"use client";

import { GlassCard } from "@/components/GlassCard";
import { PageShell } from "@/components/PageShell";
import { Target, Eye, TrendingUp, MapPin } from "lucide-react";

export default function AboutPage() {
  return (
    <PageShell active="about" variant="framed">
      <div className="max-w-5xl mx-auto">
        <div className="grid lg:grid-cols-[1fr_1.15fr] gap-8 items-center">
          <div>
            <h1 className="text-4xl lg:text-5xl font-extrabold text-white leading-tight">
              About
              <br />
              <span className="text-[#38bdf8] text-glow">FloodGuard</span>
            </h1>
            <div className="w-24 h-1 rounded-full bg-gradient-to-r from-[#38bdf8] to-transparent mt-3 mb-5" />
            <h2 className="text-xl font-semibold text-white leading-snug">
              Smarter Flood Management.
              <br />
              A Safer Tomorrow.
            </h2>
            <p className="mt-4 text-sm text-[#94b3d1] leading-relaxed">
              <span className="text-[#38bdf8] font-semibold">FloodGuard</span> is an
              intelligent early warning system that uses real-time data, AI and
              advanced analytics to detect flood risks, predict potential areas,
              and send instant alerts to help communities stay safe.
            </p>
          </div>

          <div className="relative h-60 sm:h-68 rounded-2xl overflow-hidden border border-[#38bdf8]/35 shadow-[0_0_30px_rgba(56,189,248,0.18)]">
            <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1525874684015-58379d421a52?w=1200&q=80')] bg-cover bg-center" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071326]/90 via-[#071326]/30 to-[#0e2a4d]/40" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-24 h-24 rounded-full border border-[#38bdf8]/40 bg-[#38bdf8]/10 backdrop-blur-sm flex items-center justify-center shadow-[0_0_40px_rgba(56,189,248,0.45)]">
                <MapPin size={38} className="text-[#7dd3fc]" />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 grid md:grid-cols-3 gap-5 items-stretch">
          <GlassCard padding="lg" glow={true}>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-full bg-[#38bdf8]/15 flex items-center justify-center border border-[#38bdf8]/35 flex-shrink-0">
                <Target size={20} className="text-[#38bdf8]" />
              </div>
              <h3 className="text-base font-semibold text-white">Our Mission</h3>
            </div>
            <p className="text-sm text-[#94b3d1] leading-relaxed">
              To prevent flood disasters by providing early warnings and
              actionable insights.
            </p>
          </GlassCard>

          <GlassCard padding="lg" glow={true}>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-full bg-[#38bdf8]/15 flex items-center justify-center border border-[#38bdf8]/35 flex-shrink-0">
                <Eye size={20} className="text-[#38bdf8]" />
              </div>
              <h3 className="text-base font-semibold text-white">Our Vision</h3>
            </div>
            <p className="text-sm text-[#94b3d1] leading-relaxed">
              A safer, more resilient world where communities are prepared for
              natural risks.
            </p>
          </GlassCard>

          <GlassCard padding="lg" glow={true}>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-full bg-[#38bdf8]/15 flex items-center justify-center border border-[#38bdf8]/35 flex-shrink-0">
                <TrendingUp size={20} className="text-[#38bdf8]" />
              </div>
              <h3 className="text-base font-semibold text-white">Our Impact</h3>
            </div>
            <p className="text-sm text-[#94b3d1] leading-relaxed">
              Reducing flood damage, saving lives, and building stronger
              communities.
            </p>
          </GlassCard>
        </div>

        <p className="mt-8 text-right text-[#7dd3fc] italic font-medium text-lg">
          Together for
          <br />
          a Flood-Safe Future
        </p>
      </div>
    </PageShell>
  );
}
