"use client";

import { GlassCard } from "@/components/GlassCard";
import { PageShell } from "@/components/PageShell";
import { useLang } from "@/context/LanguageContext";
import { Settings as SettingsIcon, Globe, Check } from "lucide-react";

export default function SettingsPage() {
  const { lang, setLang, t } = useLang();

  return (
    <PageShell active="settings" variant="framed">
      <div className="max-w-5xl mx-auto grid lg:grid-cols-[1fr_420px] gap-10 items-center py-4">
        <div>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#38bdf8] to-[#0284c7] text-white text-sm font-semibold shadow-[0_0_22px_rgba(56,189,248,0.45)]">
            <SettingsIcon size={16} />
            {t("settings")}
          </div>
          <h1 className="mt-6 text-5xl lg:text-6xl font-bold text-white tracking-tight">
            {t("settings")}
          </h1>
          <p className="mt-4 text-lg text-[#8fb5dc] font-medium max-w-md">
            {t("settingsSubtitle")}
          </p>
          <div className="mt-7 flex gap-2">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="inline-block w-7 h-2.5 -skew-x-12 rounded-sm bg-gradient-to-r from-[#38bdf8] to-[#0284c7]"
                style={{ opacity: 1 - i * 0.16 }}
              />
            ))}
          </div>
        </div>

        <GlassCard padding="lg" glow={true} className="w-full">
          <div className="flex items-center gap-4 pb-5 border-b border-white/10">
            <div className="w-14 h-14 rounded-full bg-[#38bdf8]/15 flex items-center justify-center border border-[#38bdf8]/35 glow-cyan flex-shrink-0">
              <Globe size={28} className="text-[#38bdf8]" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">
                {t("language")}
              </h2>
              <p className="text-sm text-[#94b3d1]">{t("chooseLanguage")}</p>
            </div>
          </div>

          <div className="flex gap-3 pt-5">
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-full font-semibold text-sm transition cursor-pointer ${
                lang === "en"
                  ? "bg-gradient-to-r from-[#38bdf8] to-[#0284c7] text-white shadow-[0_0_20px_rgba(56,189,248,0.45)]"
                  : "border border-white/20 text-white hover:bg-white/5"
              }`}
            >
              {t("english")}
              {lang === "en" && <Check size={16} />}
            </button>
            <button
              type="button"
              onClick={() => setLang("fr")}
              className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-full font-semibold text-sm transition cursor-pointer ${
                lang === "fr"
                  ? "bg-gradient-to-r from-[#38bdf8] to-[#0284c7] text-white shadow-[0_0_20px_rgba(56,189,248,0.45)]"
                  : "border border-white/20 text-white hover:bg-white/5"
              }`}
            >
              {t("french")}
              {lang === "fr" && <Check size={16} />}
            </button>
          </div>
        </GlassCard>
      </div>
    </PageShell>
  );
}
