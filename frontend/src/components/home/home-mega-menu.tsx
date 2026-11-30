"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { HOME_LEVEL_LINKS, HOME_NAV_GROUPS, type HomeNavGroup } from "@/components/home/home-nav-links";
import { cn } from "@/lib/utils";

const CLOSE_DELAY_MS = 140;
const SLIDE_PX = 56;
const EASE = [0.2, 0, 0, 1] as const;

/** Бүлэг солигдоход чиглэлээсээ хамаарч орж ирэх/гарах (d = 1 баруун тийш, -1 зүүн тийш) */
const slide = {
  enter: (d: number) => ({ x: d * SLIDE_PX, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (d: number) => ({ x: -d * SLIDE_PX, opacity: 0 }),
};

function NavLink({ href, className, children, onNavigate }: { href: string; className: string; children: React.ReactNode; onNavigate: () => void }) {
  // Нүүр хуудсын anchor-ууд энгийн <a>, бусад нь Next Link
  if (href.startsWith("#")) {
    return (
      <a href={href} className={className} onClick={onNavigate}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} onClick={onNavigate}>
      {children}
    </Link>
  );
}

function GroupPanel({ group, onNavigate }: { group: HomeNavGroup; onNavigate: () => void }) {
  return (
    <div className="p-3">
      <ul className="grid grid-cols-2 gap-1">
        {group.items.map(({ href, label, desc, icon: Icon }) => (
          <li key={href}>
            <NavLink
              href={href}
              onNavigate={onNavigate}
              className="group flex items-start gap-3 rounded-2xl p-3 transition-colors hover:bg-ink-900"
            >
              {Icon && (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-b-4 border-ink-700 bg-ink-800 text-brand">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
              )}
              <span className="min-w-0">
                <span className="block font-display text-sm font-extrabold text-mist-50">{label}</span>
                {desc && <span className="mt-0.5 block text-xs leading-snug text-mist-400">{desc}</span>}
              </span>
            </NavLink>
          </li>
        ))}
      </ul>
      {group.id === "levels" && (
        <div className="mt-2 border-t-2 border-ink-700 px-3 pb-1 pt-3">
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-mist-400">Түвшин бүрийн дүрэм</p>
          <ul className="flex flex-wrap gap-2">
            {HOME_LEVEL_LINKS.map((l) => (
              <li key={l.code}>
                <Link
                  href={l.href}
                  onClick={onNavigate}
                  title={l.name}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-b-4 border-ink-700 px-3 py-1.5 font-display text-sm font-extrabold text-mist-100 transition-colors hover:border-brand/60 hover:text-brand"
                >
                  {l.code}
                  <span className="text-xs font-bold text-mist-400">{l.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Desktop header цэс — бүлэг бүр hover/focus дээр dropdown, бүлэг хооронд чиглэлтэй гулсалт */
export function HomeMegaMenu() {
  const [active, setActive] = useState<number | null>(null);
  const [direction, setDirection] = useState(0);
  const prevRef = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);
  const triggerRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const cancelClose = () => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };

  const open = useCallback((i: number) => {
    cancelClose();
    const prev = prevRef.current;
    setDirection(prev === null || prev === i ? 0 : i > prev ? 1 : -1);
    prevRef.current = i;
    setActive(i);
  }, []);

  const close = useCallback(() => {
    cancelClose();
    prevRef.current = null;
    setActive(null);
  }, []);

  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(close, CLOSE_DELAY_MS);
  };

  // Escape — хааж, focus-ийг идэвхтэй товч руу буцаана
  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const trigger = triggerRefs.current[active];
      close();
      trigger?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, close]);

  useEffect(() => () => cancelClose(), []);

  const focusFirstLink = () => {
    // Panel render хийгдсэний дараа
    window.requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>("a")?.focus());
  };

  return (
    <div
      ref={wrapperRef}
      className="relative hidden lg:block"
      onPointerEnter={cancelClose}
      onPointerLeave={scheduleClose}
      onBlur={(e) => {
        if (!wrapperRef.current?.contains(e.relatedTarget as Node | null)) close();
      }}
    >
      <nav aria-label="Үндсэн цэс">
        <ul className="flex items-center gap-1">
          {HOME_NAV_GROUPS.map((g, i) => {
            const isOpen = active === i;
            return (
              <li key={g.id}>
                <button
                  ref={(el) => {
                    triggerRefs.current[i] = el;
                  }}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={isOpen ? panelId : undefined}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") open(i);
                  }}
                  onClick={() => (isOpen ? close() : open(i))}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      open(i);
                      focusFirstLink();
                    }
                  }}
                  className={cn(
                    "relative whitespace-nowrap rounded-xl px-3 py-2 text-sm font-bold transition-colors",
                    isOpen ? "text-mist-50" : "text-mist-300 hover:text-mist-50",
                  )}
                >
                  {/* Идэвхтэй товчны ард гулсаж шилжих тодруулга */}
                  {isOpen && (
                    <motion.span
                      layoutId="home-nav-highlight"
                      className="absolute inset-0 rounded-xl bg-ink-900"
                      transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                      aria-hidden
                    />
                  )}
                  <span className="relative inline-flex items-center gap-1">
                    {g.label}
                    <ChevronDown
                      className={cn("h-3.5 w-3.5 transition-transform duration-200", isOpen && "rotate-180")}
                      aria-hidden
                    />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <AnimatePresence>
        {active !== null && (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }}
            transition={{ duration: 0.18, ease: EASE }}
            className="absolute left-1/2 top-full z-50 w-[560px] -ml-[280px] pt-3"
          >
            <motion.div
              id={panelId}
              ref={panelRef}
              layout
              transition={{ layout: { duration: 0.22, ease: EASE } }}
              className="overflow-hidden rounded-3xl border-2 border-b-[5px] border-ink-700 bg-ink-800 shadow-xl shadow-black/10"
            >
              <AnimatePresence initial={false} mode="popLayout" custom={direction}>
                <motion.div
                  key={HOME_NAV_GROUPS[active].id}
                  custom={direction}
                  variants={slide}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.22, ease: EASE }}
                >
                  <GroupPanel group={HOME_NAV_GROUPS[active]} onNavigate={close} />
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
