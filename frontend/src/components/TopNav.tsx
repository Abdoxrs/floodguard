"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { User, Settings, Info, HelpCircle, Map } from "lucide-react";
import { Logo } from "@/components/LayoutParts";
import { useLang } from "@/context/LanguageContext";

interface TopNavProps {
  /** Whether to show the center/right nav links (Overview, How It Works, About). */
  showLinks?: boolean;
  /** Which link is active when showLinks is true. */
  active?: "overview" | "how" | "about" | "settings";
  /** Show FG badge instead of user icon. */
  showInitials?: boolean;
}

export function TopNav({
  showLinks = false,
  active,
  showInitials = false,
}: TopNavProps) {
  const { t } = useLang();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const navLinks = [
    { href: "/dashboard/map", label: t("overview"), key: "overview" as const },
    { href: "/how-it-works", label: t("howItWorks"), key: "how" as const },
    { href: "/about", label: t("about"), key: "about" as const },
  ];

  return (
    <header className="w-full max-w-[1440px] mx-auto flex items-center justify-between px-6 lg:px-10 py-4">
      <Logo />

      <div className="flex items-center gap-6 lg:gap-8">
        {showLinks && (
          <nav className="hidden md:flex items-center gap-7">
            {navLinks.map((item) => {
              const isActive = active === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`relative py-1.5 text-sm font-medium transition ${
                    isActive
                      ? "text-white"
                      : "text-[#94b3d1] hover:text-white"
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-[#38bdf8] to-[#00d4ff] shadow-[0_0_10px_rgba(56,189,248,0.85)]" />
                  )}
                </Link>
              );
            })}
          </nav>
        )}

        {showLinks && <span className="hidden md:block w-px h-5 bg-white/15" />}

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="w-10 h-10 rounded-full bg-[#0e2240]/80 border border-[#38bdf8]/35 flex items-center justify-center text-[#7dd3fc] hover:border-[#38bdf8] hover:shadow-[0_0_16px_rgba(56,189,248,0.35)] transition cursor-pointer"
            aria-label="Navigation menu"
          >
            {showInitials ? (
              <span className="text-xs font-bold tracking-wider text-white">
                FG
              </span>
            ) : (
              <User size={18} />
            )}
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-52 glass-strong rounded-2xl p-1.5 z-[900] text-sm">
              <Link
                href="/dashboard/map"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#c8d9ef] hover:text-white hover:bg-white/10 transition"
              >
                <Map size={15} className="text-[#38bdf8]" />
                {t("overview")}
              </Link>
              <Link
                href="/how-it-works"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#c8d9ef] hover:text-white hover:bg-white/10 transition"
              >
                <HelpCircle size={15} className="text-[#38bdf8]" />
                {t("howItWorks")}
              </Link>
              <Link
                href="/about"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#c8d9ef] hover:text-white hover:bg-white/10 transition"
              >
                <Info size={15} className="text-[#38bdf8]" />
                {t("about")}
              </Link>
              <Link
                href="/settings"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#c8d9ef] hover:text-white hover:bg-white/10 transition"
              >
                <Settings size={15} className="text-[#38bdf8]" />
                {t("settings")}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
