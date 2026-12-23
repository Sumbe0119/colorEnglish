// frontend/src/components/layout/mobile-tab-bar.tsx
// Mobile/tablet (lg-ээс доош) доод tab bar — апп шиг гол хэсгүүд рүү нэг товшилтоор. «Тоглоом» нь доороос гарах sheet.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Gamepad2, GraduationCap, Home, LayoutDashboard, LogIn, UserRound, X, type LucideIcon } from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import { GAME_LINKS } from "@/components/layout/app-nav";
import { withNext } from "@/components/layout/guest-shell-cta";
import { cn } from "@/lib/utils";

const GAME_DESC: Record<string, string> = {
  "/sentence-builder": "Үгсээс зөв өгүүлбэр угсар",
  "/type-rush": "Хурдан, зөв бичиж түрүүл",
  "/tug-of-war": "Хоосон зайг нөхөж олс тат",
  "/draw-guess": "Найзуудтайгаа зурж, таа",
  "/listening": "Бодит ярианаас үг сонсож тоол",
  "/leaderboard": "Шилдэг тоглогчид",
};

const isGameRoute = (p: string) => GAME_LINKS.some((g) => g.isActive(p));

/** Тоглолт / бүтэн дэлгэцийн уншлагын үед tab bar-ыг нууна (Duolingo хичээлийн үеэр нуудагтай адил) */
export function hidesTabBar(pathname: string) {
  if (/^\/reading\/[^/]+\/(read|practice)(\/|$)/.test(pathname)) return true;
  if (/^\/listening\/[^/]+/.test(pathname)) return true;
  return ["/sentence-builder", "/type-rush", "/tug-of-war", "/draw-guess"].some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Tab bar нуугдсан (тоглолтын) дэлгэцээс буцах эх хуудас — шууд холбоосоор орж ирсэн үед */
export function fullscreenParentHref(pathname: string, signedIn: boolean) {
  const practice = /^\/reading\/([^/]+)\/(read|practice)(\/|$)/.exec(pathname);
  if (practice) return `/reading/${practice[1]}`;
  if (/^\/listening\/[^/]+/.test(pathname)) return "/listening";
  return signedIn ? "/dashboard" : "/";
}

function TabItem({
  href,
  label,
  icon: Icon,
  active,
  onClick,
}: {
  href?: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span
        className={cn(
          "flex h-8 w-12 items-center justify-center rounded-xl transition-colors motion-safe:group-active:scale-95",
          active ? "bg-brand/15 text-brand" : "text-mist-400 group-hover:text-mist-100",
        )}
      >
        <Icon className="h-5 w-5" aria-hidden strokeWidth={active ? 2.5 : 2} />
      </span>
      <span className={cn("text-[11px] font-bold leading-none", active ? "text-brand" : "text-mist-400")}>{label}</span>
    </>
  );
  const className = "group flex min-w-0 flex-1 flex-col items-center gap-1 py-2";
  return href ? (
    <Link href={href} className={className} aria-current={active ? "page" : undefined}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={className} aria-haspopup="dialog">
      {body}
    </button>
  );
}

export function MobileTabBar() {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const [gamesOpen, setGamesOpen] = useState(false);

  useEffect(() => {
    setGamesOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!gamesOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setGamesOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [gamesOpen]);

  const startsWith = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

  return (
    <>
      <nav
        aria-label="Доод цэс"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-600/80 bg-ink-900 pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="mx-auto flex max-w-lg items-stretch px-1">
          {user ? (
            <TabItem href="/dashboard" label="Самбар" icon={LayoutDashboard} active={startsWith("/dashboard")} />
          ) : (
            <TabItem href="/" label="Нүүр" icon={Home} active={false} />
          )}
          <TabItem href="/rule" label="Дүрэм" icon={GraduationCap} active={startsWith("/rule")} />
          <TabItem href="/reading" label="Өгүүллэг" icon={BookOpen} active={startsWith("/reading")} />
          <TabItem label="Тоглоом" icon={Gamepad2} active={gamesOpen || isGameRoute(pathname)} onClick={() => setGamesOpen(true)} />
          {user ? (
            <TabItem href="/profile" label="Профайл" icon={UserRound} active={startsWith("/profile") || startsWith("/billing")} />
          ) : (
            <TabItem href={withNext("/login", pathname)} label="Нэвтрэх" icon={LogIn} active={false} />
          )}
        </div>
      </nav>

      <AnimatePresence>
        {gamesOpen && (
          <motion.div
            key="games-sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[90] flex items-end bg-ink-950/75 backdrop-blur-sm lg:hidden"
            onClick={() => setGamesOpen(false)}
          >
            <motion.div
              drag="y"
              dragConstraints={{top:0,bottom:0}}
              dragElastic={{top:0,bottom:0.35}}
              onDragEnd={(_, info) => {
                if (info.offset.y > 90 || info.velocity.y > 550) setGamesOpen(false);
              }}
              role="dialog"
              aria-modal="true"
              aria-label="Тоглоомууд"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "tween", duration: 0.25, ease: "easeOut" }}
              className="max-h-[90dvh] overflow-y-auto overscroll-contain w-full rounded-t-3xl border-t border-ink-600/80 bg-ink-900 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="touch-none mx-auto mb-3 h-1.5 w-10 rounded-full bg-ink-600" aria-hidden />
              <div className="mb-2 flex items-center justify-between">
                <p className="font-display text-lg font-extrabold text-mist-50">Тоглоомууд</p>
                <button
                  type="button"
                  onClick={() => setGamesOpen(false)}
                  className="rounded-lg p-1.5 text-mist-400 hover:bg-ink-800 hover:text-mist-50"
                  aria-label="Хаах"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>
              <ul className="grid grid-cols-2 gap-2">
                {GAME_LINKS.map((g) => {
                  const Icon = g.icon ?? Gamepad2;
                  const active = g.isActive(pathname);
                  return (
                    <li key={g.href}>
                      <Link
                        href={g.href}
                        className={cn(
                          "flex h-full flex-col gap-2 rounded-2xl border-2 border-b-4 p-3 transition-colors",
                          active ? "border-brand/60 bg-brand/10" : "border-ink-700 bg-ink-800 hover:border-ink-500",
                        )}
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand/15 text-brand">
                          <Icon className="h-5 w-5" aria-hidden />
                        </span>
                        <span className="text-sm font-extrabold text-mist-50">{g.label}</span>
                        <span className="text-xs leading-snug text-mist-400">{GAME_DESC[g.href]}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
