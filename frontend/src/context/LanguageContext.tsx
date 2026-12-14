"use client";

import { createContext, useContext, useState, useCallback } from "react";

export type Lang = "en" | "fr";

const dict: Record<Lang, Record<string, string>> = {
  en: {
    overview: "Overview",
    howItWorks: "How It Works",
    about: "About",
    settings: "Settings",
    home: "Home",
    map: "Map",
    location: "Location",
    layers: "Layers",
    analytics: "Analytics",
    logout: "Log Out",
    language: "Language",
    chooseLanguage: "Choose your preferred language",
    english: "English",
    french: "French",
    settingsSubtitle: "Manage your preferences and account settings.",
  },
  fr: {
    overview: "Aperçu",
    howItWorks: "Comment ça marche",
    about: "À propos",
    settings: "Paramètres",
    home: "Accueil",
    map: "Carte",
    location: "Emplacement",
    layers: "Calques",
    analytics: "Analyses",
    logout: "Se déconnecter",
    language: "Langue",
    chooseLanguage: "Choisissez votre langue préférée",
    english: "Anglais",
    french: "Français",
    settingsSubtitle: "Gérez vos préférences et les paramètres de votre compte.",
  },
};

type LangCtx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: keyof (typeof dict)["en"]) => string;
};

const Ctx = createContext<LangCtx | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem("fg-lang", l);
    } catch {}
  }, []);
  const t = useCallback((key: keyof (typeof dict)["en"]) => dict[lang][key] || key, [lang]);
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function useLang() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useLang must be used within LanguageProvider");
  return c;
}
