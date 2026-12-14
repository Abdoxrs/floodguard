"use client";

import { TopNav } from "@/components/TopNav";
import { LeftRail } from "@/components/LeftRail";
import { WaveFooter } from "@/components/LayoutParts";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-svh flex flex-col text-white">
      <TopNav showLinks={false} />

      <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pb-4 flex flex-col">
        <div className="flex-1 flex rounded-3xl border border-[#38bdf8]/20 bg-[#091930]/92 shadow-[0_18px_44px_rgba(0,0,0,0.45)] overflow-hidden">
          <LeftRail />
          <main className="flex-1 min-w-0 p-4 sm:p-5 lg:p-6 grid gap-5 lg:grid-cols-[1fr_360px] content-start">
            {children}
          </main>
        </div>
      </div>

      <WaveFooter />
    </div>
  );
}
