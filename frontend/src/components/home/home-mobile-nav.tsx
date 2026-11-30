"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { HOME_NAV_GROUPS } from "@/components/home/home-nav-links";
import { ThemeToggle } from "@/components/home/theme-toggle";

/** lg-ээс доош харагдах цэс — бүлгээр. Escape дарахад хаагдаж, focus товч руу буцна. */
export function HomeMobileNav() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => setOpen(false);
  const linkClass = "block rounded-xl px-3 py-2.5 text-base font-bold text-mist-200 transition-colors hover:bg-ink-900 hover:text-mist-50";

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Цэс хаах" : "Цэс нээх"}
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink-700 text-mist-200 transition-colors hover:bg-ink-900 hover:text-mist-50 lg:hidden"
      >
        {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
      </button>

      <nav
        id={panelId}
        aria-label="Үндсэн цэс"
        hidden={!open}
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain border-b-2 border-ink-700 bg-ink-950 px-4 py-4 lg:hidden"
      >
        {/* Утсан дээр header-т "Нэвтрэх" харагдахгүй тул drawer-ийн хамгийн дээр — гүйлгэхгүйгээр харагдана */}
        <div className="mx-auto mb-5 grid max-w-6xl grid-cols-2 gap-3 sm:hidden">
          <Link href="/login" onClick={close} className="btn-chunky-ghost px-4 py-2.5 text-sm">
            Нэвтрэх
          </Link>
          <Link href="/register" onClick={close} className="btn-chunky px-4 py-2.5 text-sm">
            Бүртгүүлэх
          </Link>
        </div>
        <div className="mx-auto grid max-w-6xl gap-5 sm:grid-cols-2">
          {HOME_NAV_GROUPS.map((g) => (
            <section key={g.id} aria-labelledby={`${panelId}-${g.id}`}>
              <h2 id={`${panelId}-${g.id}`} className="mb-1 px-3 text-xs font-bold uppercase tracking-widest text-mist-400">
                {g.label}
              </h2>
              <ul>
                {g.items.map(({ href, label }) => (
                  <li key={href}>
                    {href.startsWith("#") ? (
                      <a href={href} onClick={close} className={linkClass}>
                        {label}
                      </a>
                    ) : (
                      <Link href={href} onClick={close} className={linkClass}>
                        {label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <div className="mx-auto mt-5 flex max-w-6xl flex-wrap items-center gap-3 border-t-2 border-ink-700 pt-4">
          <ThemeToggle showLabels />
        </div>
      </nav>
    </>
  );
}
