"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark" | "system";
type Resolved = "light" | "dark";

export const THEME_STORAGE_KEY = "ce-theme";

/**
 * <head> дотор hydration-аас өмнө ажиллана — анивчихгүйн тулд html[data-theme]-ийг шууд тавина.
 * globals.css-ийн :root[data-theme='light'] — бүх апп (нүүр, нэвтрэх, суралцах хэсэг, admin) дагана.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem('${THEME_STORAGE_KEY}');if(m!=='light'&&m!=='dark')m='system';var r=m==='system'?(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):m;document.documentElement.dataset.theme=r;document.documentElement.dataset.themeMode=m;}catch(e){document.documentElement.dataset.theme='dark';}})();`;

type ThemeContextValue = { mode: ThemeMode; resolved: Resolved; setMode: (m: ThemeMode) => void };

const ThemeContext = createContext<ThemeContextValue | null>(null);

function systemTheme(): Resolved {
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("system");
  const [resolved, setResolved] = useState<Resolved>("dark");

  // Init script-ийн тавьсан утгаас эхэлнэ
  useEffect(() => {
    const m = document.documentElement.dataset.themeMode;
    setModeState(m === "light" || m === "dark" ? m : "system");
    setResolved(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);

  const apply = useCallback((m: ThemeMode) => {
    const r = m === "system" ? systemTheme() : m;
    document.documentElement.dataset.theme = r;
    document.documentElement.dataset.themeMode = m;
    setResolved(r);
  }, []);

  const setMode = useCallback(
    (m: ThemeMode) => {
      setModeState(m);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, m);
      } catch {
        /* хувийн горим — зөвхөн энэ удаадаа */
      }
      apply(m);
    },
    [apply],
  );

  // System горимд OS-ийн тохиргоо солигдоход дагана
  useEffect(() => {
    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => apply("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [mode, apply]);

  return <ThemeContext.Provider value={{ mode, resolved, setMode }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
