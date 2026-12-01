"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Menu, X } from "lucide-react";
import { HomeMobileAuth } from "@/components/home/home-auth-actions";
import { HOME_NAV_GROUPS } from "@/components/home/home-nav-links";
import { ThemeToggle } from "@/components/home/theme-toggle";
import { cn } from "@/lib/utils";

/**
 * lg-ээс доош харагдах цэс — баруунаас гулсаж нээгдэх drawer, бүлгүүд нь accordion (нэг удаад нэг нээлттэй)
 * тул гүйлгэх шаардлагагүй. Header нь backdrop-blur-тай (fixed-ийн containing block болдог) тул body руу portal хийнэ.
 * Escape / backdrop дарахад хаагдаж, focus цэсний товч руу буцна.
 */
export function HomeMobileNav() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(HOME_NAV_GROUPS[0]?.id ?? null);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => setMounted(true), []);

  // Хуудас солигдоход хаана
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    // Ар талын хуудсыг гүйлгэхгүй
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  const linkClass = "block rounded-xl px-3 py-2 text-[15px] font-bold text-mist-200 transition-colors hover:bg-ink-800 hover:text-mist-50";

  const drawer = (
    <AnimatePresence>
      {open && (
        <motion.div
          key="home-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[90] flex justify-end bg-ink-950/75 backdrop-blur-sm lg:hidden"
          onClick={close}
        >
          <motion.nav
            id={panelId}
            aria-label="Үндсэн цэс"
            role="dialog"
            aria-modal="true"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.25, ease: "easeOut" }}
            className="flex h-full w-[85%] max-w-[320px] flex-col bg-ink-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-ink-700 px-4 py-3">
              <span className="font-display text-base font-extrabold text-mist-50">Цэс</span>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                className="rounded-lg p-1.5 text-mist-400 hover:bg-ink-800 hover:text-mist-50"
                aria-label="Цэс хаах"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <div className="ce-scroll min-h-0 flex-1 overflow-y-auto px-3 py-3">
              <HomeMobileAuth onNavigate={close} />
              <ul className="space-y-1">
                {HOME_NAV_GROUPS.map((g) => {
                  const isOpen = expanded === g.id;
                  const contentId = `${panelId}-${g.id}`;
                  return (
                    <li key={g.id}>
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : g.id)}
                        aria-expanded={isOpen}
                        aria-controls={contentId}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left font-display text-base font-extrabold transition-colors",
                          isOpen ? "bg-ink-800 text-mist-50" : "text-mist-200 hover:bg-ink-800",
                        )}
                      >
                        {g.label}
                        <ChevronDown className={cn("h-4 w-4 text-mist-400 transition-transform", isOpen && "rotate-180")} aria-hidden />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.ul
                            id={contentId}
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: "easeOut" }}
                            className="ml-3 overflow-hidden border-l border-ink-700 pl-2"
                          >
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
                          </motion.ul>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="shrink-0 border-t border-ink-700 p-3">
              <ThemeToggle showLabels />
            </div>
          </motion.nav>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Цэс нээх"
        onClick={() => setOpen(true)}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink-700 text-mist-200 transition-colors hover:bg-ink-900 hover:text-mist-50 lg:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden />
      </button>
      {mounted && createPortal(drawer, document.body)}
    </>
  );
}
