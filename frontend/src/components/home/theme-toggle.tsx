"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemeMode } from "@/components/providers/theme-provider";
import { cn } from "@/lib/utils";

const OPTIONS: { mode: ThemeMode; label: string; icon: typeof Sun }[] = [
  { mode: "light", label: "Цайвар", icon: Sun },
  { mode: "dark", label: "Бараан", icon: Moon },
  { mode: "system", label: "Системийн", icon: Monitor },
];

/** Цайвар / бараан / системийн горим — гурван товчтой segmented control */
export function ThemeToggle({ className, showLabels = false }: { className?: string; showLabels?: boolean }) {
  const { mode, setMode } = useTheme();

  return (
    <div role="group" aria-label="Өнгөний горим" className={cn("inline-flex rounded-xl border-2 border-ink-700 bg-ink-900 p-0.5", className)}>
      {OPTIONS.map(({ mode: m, label, icon: Icon }) => {
        const active = mode === m;
        return (
          <button
            key={m}
            type="button"
            aria-pressed={active}
            aria-label={showLabels ? undefined : `${label} горим`}
            title={`${label} горим`}
            onClick={() => setMode(m)}
            className={cn(
              "inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition-colors",
              active ? "bg-ink-800 text-brand shadow-sm" : "text-mist-400 hover:text-mist-50",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {showLabels && label}
          </button>
        );
      })}
    </div>
  );
}
