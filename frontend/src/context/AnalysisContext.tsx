"use client";

import { createContext, useContext, useCallback, useState } from "react";
import type { AnalyzeResponse } from "@/lib/api";

const STORAGE_KEY = "fg-last-analysis";

type AnalysisContextType = {
  /** Last successful /api/analyze-flood response (from map or results screen). */
  analysis: AnalyzeResponse | null;
  setAnalysis: (a: AnalyzeResponse | null) => void;
  /** Read the persisted analysis (survives navigation to /results). */
  loadStored: () => AnalyzeResponse | null;
  /** Whether the map Layers popover is open (shared with LeftRail). */
  layersOpen: boolean;
  setLayersOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
};

const AnalysisContext = createContext<AnalysisContextType | undefined>(undefined);

export function AnalysisProvider({ children }: { children: React.ReactNode }) {
  const [analysis, setAnalysisState] = useState<AnalyzeResponse | null>(null);
  const [layersOpen, setLayersOpen] = useState<boolean>(true);

  const setAnalysis = useCallback((a: AnalyzeResponse | null) => {
    setAnalysisState(a);
    try {
      if (a) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(a));
      else sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* sessionStorage unavailable — in-memory state still works */
    }
  }, []);

  const loadStored = useCallback((): AnalyzeResponse | null => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AnalyzeResponse) : null;
    } catch {
      return null;
    }
  }, []);

  return (
    <AnalysisContext.Provider
      value={{ analysis, setAnalysis, loadStored, layersOpen, setLayersOpen }}
    >
      {children}
    </AnalysisContext.Provider>
  );
}

export function useAnalysis() {
  const ctx = useContext(AnalysisContext);
  if (!ctx) throw new Error("useAnalysis must be used within AnalysisProvider");
  return ctx;
}
