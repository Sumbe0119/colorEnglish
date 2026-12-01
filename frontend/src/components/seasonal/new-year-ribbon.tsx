"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useSeasonalTheme } from "@/components/providers/seasonal-theme-provider";
import { upcomingNewYear } from "@/lib/site-settings";

const LIGHT_COLORS = ["#facc15", "#f87171", "#4ade80", "#60a5fa", "#f472b6"];

/** Нүүр хуудасны дээд талын мэндчилгээний тууз + гирлянд. Хаавал тухайн жилдээ дахиж гарахгүй. */
export function NewYearRibbon() {
  const { newYear } = useSeasonalTheme();
  const year = upcomingNewYear();
  const dismissKey = `ce-ny-ribbon-${year}`;
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(dismissKey) === "1");
    } catch {
      setDismissed(false);
    }
  }, [dismissKey]);

  if (!newYear || dismissed) return null;

  const close = () => {
    setDismissed(true);
    try {
      localStorage.setItem(dismissKey, "1");
    } catch {
      /* хувийн горим */
    }
  };

  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-[#991b1b] via-[#b91c1c] to-[#166534] text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-10 py-2 text-center text-sm font-bold">
        <span aria-hidden>🎄</span>
        <span>
          Шинэ {year} оны мэнд хүргэе!{" "}
          <span className="hidden font-semibold text-white/85 sm:inline">Шинэ ондоо Англи хэлээ сайжруулцгаая ✨</span>
        </span>
      </div>
      <button
        type="button"
        onClick={close}
        aria-label="Мэндчилгээг хаах"
        className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/15 hover:text-white"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
      {/* Гирлянд */}
      <div aria-hidden className="ce-garland pointer-events-none absolute inset-x-0 bottom-0 flex justify-between px-1">
        {Array.from({ length: 40 }, (_, i) => (
          <span key={i} style={{ backgroundColor: LIGHT_COLORS[i % LIGHT_COLORS.length], animationDelay: `${(i % 5) * 0.35}s` }} />
        ))}
      </div>
    </div>
  );
}
