"use client";

import Link from "next/link";
import { Home, MapPin, Layers, BarChart3, Settings } from "lucide-react";
import { TopNav } from "@/components/TopNav";
import { WaveFooter } from "@/components/LayoutParts";
import { useLang } from "@/context/LanguageContext";

export function PageShell({
  children,
  active = "about",
  variant = "framed",
}: {
  children: React.ReactNode;
  active?: "map" | "about" | "how" | "settings";
  variant?: "framed" | "open";
}) {
  const { t } = useLang();

  const topActive = active === "map" ? "overview" : active;

  const railItems = [
    { href: "/dashboard/map", icon: Home, label: t("home"), id: "home" },
    { href: "/dashboard/map", icon: MapPin, label: t("location"), id: "location" },
    { href: "/dashboard/map", icon: Layers, label: t("layers"), id: "layers" },
    { href: "/dashboard/results", icon: BarChart3, label: t("analytics"), id: "analytics" },
    { href: "/settings", icon: Settings, label: t("settings"), id: "settings" },
  ];

  return (
    <div className="min-h-svh flex flex-col text-white">
      <TopNav
        showLinks={true}
        active={topActive}
        showInitials={active === "settings" || active === "about"}
      />

      {variant === "framed" ? (
        <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pb-4 flex flex-col">
          <div className="flex-1 flex rounded-3xl border border-[#38bdf8]/20 bg-[#091930]/92 shadow-[0_18px_44px_rgba(0,0,0,0.45)] overflow-hidden">
            <aside className="hidden sm:flex flex-col py-6 px-3 border-r border-white/10 bg-[#08162b]/60 w-24 flex-shrink-0">
              <div className="flex flex-col gap-2">
                {railItems.map((item) => {
                  const isActive =
                    (active === "about" && item.id === "home") ||
                    (active === "settings" && item.id === "settings");
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      className={`flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl transition text-[11px] font-medium ${
                        isActive
                          ? "bg-gradient-to-br from-[#38bdf8]/35 to-[#0284c7]/25 border border-[#38bdf8]/60 text-white shadow-[0_0_18px_rgba(56,189,248,0.4)]"
                          : "text-[#7ea4d0] hover:text-white hover:bg-white/5 border border-transparent"
                      }`}
                    >
                      <item.icon size={18} />
                      <span className="truncate max-w-full">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </aside>
            <main className="flex-1 min-w-0 p-6 lg:p-10">{children}</main>
          </div>
        </div>
      ) : (
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-6 lg:px-10 py-6">
          {children}
        </main>
      )}

      <WaveFooter />
    </div>
  );
}
