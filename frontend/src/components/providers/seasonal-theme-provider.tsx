"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getSeasonalTheme, type SeasonalTheme } from "@/lib/site-settings";
import { Snowfall } from "@/components/seasonal/snowfall";

const CACHE_KEY = "ce-seasonal-theme";

type SeasonalContextValue = SeasonalTheme & {
  /** Admin товч дарсны дараа серверийн хариуг шууд тусгана */
  apply: (next: SeasonalTheme) => void;
};

const SeasonalContext = createContext<SeasonalContextValue | null>(null);

function readCache(): SeasonalTheme | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SeasonalTheme>;
    return typeof parsed.newYear === "boolean" ? { newYear: parsed.newYear } : null;
  } catch {
    return null;
  }
}

function writeCache(value: SeasonalTheme) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(value));
  } catch {
    /* хувийн горим */
  }
}

/**
 * Улирлын theme (шинэ жил): html[data-season='new-year'] тавьж, цас оруулна.
 * Сүүлийн утгыг localStorage-д кэшилж эхний render-т ашиглана, дараа нь серверээс шинэчилнэ.
 * Хичээлийн бичвэрийг халхлахгүй байхаар зөвхөн нүүрэнд цас оруулна.
 */
export function SeasonalThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<SeasonalTheme>({ newYear: false });
  const pathname = usePathname();

  const apply = useCallback((next: SeasonalTheme) => {
    setTheme(next);
    writeCache(next);
  }, []);

  useEffect(() => {
    const cached = readCache();
    if (cached) setTheme(cached);
    let cancelled = false;
    getSeasonalTheme()
      .then((fresh) => {
        if (!cancelled) apply({ newYear: fresh.newYear === true });
      })
      .catch(() => {
        /* сервер унтарсан үед кэшээрээ үлдэнэ */
      });
    return () => {
      cancelled = true;
    };
  }, [apply]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme.newYear) root.dataset.season = "new-year";
    else delete root.dataset.season;
  }, [theme.newYear]);

  const showSnow = theme.newYear && pathname === "/";

  return (
    <SeasonalContext.Provider value={{ ...theme, apply }}>
      {children}
      {showSnow && <Snowfall />}
    </SeasonalContext.Provider>
  );
}

export function useSeasonalTheme() {
  const ctx = useContext(SeasonalContext);
  if (!ctx) throw new Error("useSeasonalTheme must be used inside SeasonalThemeProvider");
  return ctx;
}
