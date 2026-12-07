"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getAccessibleInk, hexToRgba } from "@/lib/contrast";

export type UITheme = "dark" | "light";
export type UIDensity = "compact" | "default" | "comfortable";

export interface AccentPreset {
  id: string;
  name: string;
  dark: string;
  light: string;
}

export const ACCENT_PRESETS: readonly AccentPreset[] = [
  { id: "cobalt", name: "Cobalt", dark: "#3B82F6", light: "#2563EB" },
  { id: "emerald", name: "Emerald", dark: "#34D399", light: "#059669" },
  { id: "amber", name: "Amber", dark: "#FBBF24", light: "#B45309" },
  { id: "crimson", name: "Crimson", dark: "#F87171", light: "#DC2626" },
] as const;

export interface UISystemContextValue {
  theme: UITheme;
  setTheme: (theme: UITheme) => void;
  toggleTheme: () => void;
  density: UIDensity;
  setDensity: (density: UIDensity) => void;
  accentPreset: AccentPreset;
  setAccentPresetById: (id: string) => void;
  presets: readonly AccentPreset[];
}

const UISystemContext = createContext<UISystemContextValue | null>(null);

export interface UISystemProviderProps {
  children: React.ReactNode;
  defaultTheme?: UITheme;
  defaultDensity?: UIDensity;
  defaultAccentId?: string;
}

export function UISystemProvider({
  children,
  defaultTheme = "dark",
  defaultDensity = "default",
  defaultAccentId = "cobalt",
}: UISystemProviderProps) {
  const [theme, setTheme] = useState<UITheme>(defaultTheme);
  const [density, setDensity] = useState<UIDensity>(defaultDensity);
  const [accentId, setAccentId] = useState<string>(defaultAccentId);

  const accentPreset = useMemo(
    () => ACCENT_PRESETS.find((p) => p.id === accentId) ?? ACCENT_PRESETS[0],
    [accentId]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const setAccentPresetById = useCallback((id: string) => {
    if (ACCENT_PRESETS.some((p) => p.id === id)) {
      setAccentId(id);
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    root.setAttribute("data-density", density);

    const activeAccentHex = theme === "dark" ? accentPreset.dark : accentPreset.light;
    const accessibleFg = getAccessibleInk(activeAccentHex);
    const tintAlpha = theme === "dark" ? 0.14 : 0.1;
    const borderAlpha = theme === "dark" ? 0.28 : 0.26;

    root.style.setProperty("--ui-accent", accentPreset.dark);
    root.style.setProperty("--ui-accent-deep", accentPreset.light);
    root.style.setProperty("--ui-accent-fg", accessibleFg);
    root.style.setProperty("--ui-accent-tint", hexToRgba(activeAccentHex, tintAlpha));
    root.style.setProperty("--ui-accent-border", hexToRgba(activeAccentHex, borderAlpha));
  }, [theme, density, accentPreset]);

  const value = useMemo<UISystemContextValue>(
    () => ({
      theme,
      setTheme,
      toggleTheme,
      density,
      setDensity,
      accentPreset,
      setAccentPresetById,
      presets: ACCENT_PRESETS,
    }),
    [theme, toggleTheme, density, accentPreset, setAccentPresetById]
  );

  return (
    <UISystemContext.Provider value={value}>{children}</UISystemContext.Provider>
  );
}

export function useUISystem(): UISystemContextValue {
  const ctx = useContext(UISystemContext);
  if (!ctx) {
    throw new Error("useUISystem must be used within a <UISystemProvider>");
  }
  return ctx;
}
