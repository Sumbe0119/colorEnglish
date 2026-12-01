"use client";

import { useSeasonalTheme } from "@/components/providers/seasonal-theme-provider";
import { cn } from "@/lib/utils";

/**
 * Логоны icon дээр тавих Санта малгай — шинэ жилийн theme асаалттай үед л.
 * Эцэг элемент нь `relative` байх ёстой.
 */
export function SantaHat({ className }: { className?: string }) {
  const { newYear } = useSeasonalTheme();
  if (!newYear) return null;
  return (
    <svg
      viewBox="0 0 64 56"
      aria-hidden
      className={cn("pointer-events-none absolute -right-[38%] -top-[44%] w-[82%] rotate-[18deg] drop-shadow-sm", className)}
    >
      {/* Конус */}
      <path d="M8 42 C14 20 30 6 50 10 C54 11 57 16 56 22 L52 32 C46 24 40 24 36 28 C30 34 26 40 24 44 Z" fill="#dc2626" />
      <path d="M24 44 C26 40 30 34 36 28 C40 24 46 24 52 32 L50 36 C46 30 40 30 36 34 C32 38 30 42 29 45 Z" fill="#991b1b" opacity="0.55" />
      {/* Цагаан хүрээ */}
      <rect x="2" y="38" width="38" height="12" rx="6" transform="rotate(-8 21 44)" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1" />
      {/* Бөмбөлөг */}
      <circle cx="54" cy="34" r="6.5" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1" />
    </svg>
  );
}
