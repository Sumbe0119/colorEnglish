"use client";

import Link from "next/link";

/** Нэвтэрсний дараа тухайн хуудас руу буцаах */
export function withNext(href: string, next?: string | null) {
  return next ? `${href}?next=${encodeURIComponent(next)}` : href;
}

/** AppShell-ийн хажуугийн цэсний доод хэсэг — зочинд бүртгүүлэх урилга */
export function GuestShellCta({ next, onNavigate }: { next?: string | null; onNavigate?: () => void }) {
  return (
    <div className="space-y-2">
      <p className="px-1 text-xs leading-snug text-mist-400">Та зочноор үзэж байна. Явцаа хадгалахын тулд бүртгүүлээрэй.</p>
      <Link href={withNext("/register", next)} onClick={onNavigate} className="btn-chunky w-full rounded-xl px-3 py-2 text-sm">
        Бүртгүүлэх
      </Link>
      <Link
        href={withNext("/login", next)}
        onClick={onNavigate}
        className="block rounded-lg px-3 py-2 text-center text-sm font-bold text-mist-300 hover:bg-ink-800 hover:text-mist-50"
      >
        Нэвтрэх
      </Link>
    </div>
  );
}
