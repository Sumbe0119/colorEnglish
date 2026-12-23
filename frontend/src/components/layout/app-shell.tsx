// frontend/src/components/layout/app-shell.tsx
// Нэвтэрсний дараах апп-ын хүрээ — sidebar (lg+), mobile header + drawer, гарах баталгаажуулалт.
// app/(app)/layout.tsx нэг л удаа render хийдэг тул хуудас солигдоход sidebar-ын төлөв хадгалагдана.
"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, LogOut, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useAuthStore } from "@/store/auth-store";
import { logout } from "@/lib/services";
import { clearOnboardingDraft } from "@/lib/onboarding-draft";
import { SubscriptionStatusBar } from "@/components/layout/subscription-status-bar";
import { LearningStyleReminder } from "@/components/layout/learning-style-reminder";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { GuestShellCta } from "@/components/layout/guest-shell-cta";
import { VipUpsellCard } from "@/components/billing/vip-upsell-card";
import { ThemeToggle } from "@/components/home/theme-toggle";
import { AppNav, appSectionTitle } from "@/components/layout/app-nav";
import { MobileTabBar, fullscreenParentHref, hidesTabBar } from "@/components/layout/mobile-tab-bar";
import { cn } from "@/lib/utils";
import { ScrollToTopButton } from "@/components/ui/scroll-to-top-button";

/** Лого — үргэлж нийтийн нүүр хуудас руу */
function HomeLogoLink({ priority }: { priority?: boolean }) {
  return (
    <Link href="/" className="inline-flex" aria-label="ColorEnglish — нүүр хуудас">
      <BrandLogo size="sm" priority={priority} />
    </Link>
  );
}

/** Sidebar / drawer-ийн доод хэсэг — өнгөний горим, VIP, хэрэглэгч, гарах (зочинд бүртгүүлэх урилга) */
function ShellFooter({ onNavigate, onLogout }: { onNavigate?: () => void; onLogout: () => void }) {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  return (
    <div className="mt-auto shrink-0 border-t border-ink-600/80 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-mist-400">Өнгө</span>
        <ThemeToggle />
      </div>
      {user ? (
        <>
          <VipUpsellCard onNavigate={onNavigate} />
          <Link href="/profile" onClick={onNavigate} className="mb-3 block rounded-lg p-1 hover:bg-ink-800/80">
            <p className="truncate text-sm font-medium text-mist-100">{user.firstName ?? "Хэрэглэгч"}</p>
            <p className="truncate text-xs text-mist-400">{user.email}</p>
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-mist-400 hover:bg-ink-800 hover:text-mist-50"
          >
            <LogOut className="h-4 w-4" aria-hidden /> Гарах
          </button>
        </>
      ) : (
        <GuestShellCta next={pathname} onNavigate={onNavigate} />
      )}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clearSession = useAuthStore((s) => s.clearSession);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  // Апп дотор хуудас солигдсон эсэх — тийм бол «буцах» нь өмнөх хуудас руу (router.back), үгүй бол эх хуудас руу
  useEffect(() => {
    if (!window.location.hash) mainRef.current?.scrollTo({top:0, behavior: 'instant'});
  }, [pathname]);
  const firstPathRef = useRef(pathname);
  const navigatedInApp = useRef(false);
  useEffect(() => {
    if (pathname !== firstPathRef.current) navigatedInApp.current = true;
  }, [pathname]);

  // Хуудас солигдоход mobile цэсийг хаана
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Esc дарахад mobile цэсийг хаана
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);

  const handleLogoutConfirm = async () => {
    setLoggingOut(true);
    try {
      await logout().catch(() => null);
      clearSession();
      // Дуусаагүй onboarding-ийн хариулт дараагийн хэрэглэгчид үлдэхгүй
      clearOnboardingDraft();
      setLogoutOpen(false);
      router.push("/login");
    } finally {
      setLoggingOut(false);
    }
  };

  const isImmersiveReader = /\/reading\/[^/]+\/read\//.test(pathname);
  const isStoryOverview = /^\/reading\/[^/]+$/.test(pathname) && pathname !== "/reading/words";
  // Mobile: доод tab bar (тоглолт, бүтэн дэлгэцийн уншлагын үед нуугдана)
  const showTabBar = !isImmersiveReader && !hidesTabBar(pathname);

  const goBack = () => {
    if (navigatedInApp.current && window.history.length > 1) router.back();
    else router.push(fullscreenParentHref(pathname, Boolean(user)));
  };

  return (
    <div className="flex h-dvh pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] overflow-hidden font-body text-mist-50">
      {/* Sidebar — viewport өндөртэй, контент scroll-оос тусдаа */}
      <aside className="ce-scroll hidden h-full w-[255px] shrink-0 flex-col overflow-y-auto border-r border-ink-600/80 bg-ink-900 lg:flex">
        <div className="shrink-0 border-b border-ink-600/80 p-5">
          <HomeLogoLink priority />
          <p className="mt-3 text-xs text-mist-400">Англи хэлийг өнгөөр нь ойлго</p>
        </div>
        <div className="flex-1">
          <AppNav />
        </div>
        <ShellFooter onLogout={() => setLogoutOpen(true)} />
      </aside>

      {/* Баруун багана — header бэхлэгдсэн, зөвхөн main scroll хийнэ */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {!isImmersiveReader && (
          <div className="shrink-0 border-b border-ink-600/80 bg-ink-900">
            {/* Mobile header — апп шиг: одоогийн хэсгийн нэр (лого нь нүүр хуудас руу) */}
            <header className="flex items-center gap-3 px-4 py-2.5 lg:hidden">
              {!showTabBar ? (
                // Тоглолтын дэлгэц — tab bar нуугдсан тул гарах замыг header-т өгнө
                <>
                  <button
                    type="button"
                    onClick={goBack}
                    className="-ml-1.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-mist-200 hover:bg-ink-800 hover:text-mist-50"
                    aria-label="Буцах"
                  >
                    <ArrowLeft className="h-5 w-5" aria-hidden />
                  </button>
                  <p className="min-w-0 truncate font-display text-lg font-extrabold text-mist-50">{appSectionTitle(pathname)}</p>
                </>
              ) : isStoryOverview ? (
                <Link href="/reading" className="inline-flex min-w-0 items-center gap-2 text-sm font-bold text-mist-300 hover:text-mist-50">
                  <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden />
                  <span className="truncate">Бүх өгүүллэг</span>
                </Link>
              ) : (
                <>
                  <Link href="/" className="inline-flex shrink-0" aria-label="ColorEnglish — нүүр хуудас">
                    <BrandLogo size="sm" iconOnly />
                  </Link>
                  <p className="min-w-0 truncate font-display text-lg font-extrabold text-mist-50">{appSectionTitle(pathname)}</p>
                </>
              )}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="ml-auto grid h-11 w-11 shrink-0 place-items-center rounded-xl text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                aria-label="Цэс нээх"
                aria-expanded={mobileMenuOpen}
              >
                <Menu className="h-5 w-5" aria-hidden />
              </button>
            </header>

            {isStoryOverview && (
              <div className="hidden border-b border-ink-600/60 px-4 py-2.5 sm:px-6 md:px-10 lg:block lg:px-10">
                <div className="mx-auto max-w-6xl">
                  <Link href="/reading" className="inline-flex items-center gap-2 text-sm text-mist-400 hover:text-mist-50">
                    <ArrowLeft className="h-4 w-4" aria-hidden /> Бүх өгүүллэг
                  </Link>
                </div>
              </div>
            )}

            {/* Хоёулаа нэвтрэлт шаарддаг API дууддаг — зочинд харуулахгүй */}
            {user && <SubscriptionStatusBar />}
            {user && <LearningStyleReminder />}
          </div>
        )}

        <main
          ref={mainRef}
          className={cn(
            "ce-scroll ce-workspace min-h-0 flex-1 overflow-x-hidden overflow-y-auto",
            isImmersiveReader ? "p-0 md:p-10" : "p-4 sm:p-6 md:p-10",
            // Tab bar-ын доор агуулга нуугдахгүй
            showTabBar && "pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-28 md:pb-28 lg:pb-10",
          )}
        >
          <div className={`mx-auto ${isImmersiveReader ? "max-w-none md:max-w-6xl" : "max-w-6xl"}`}>{children}</div>
        </main>
        {/* Бүтэн дэлгэцийн уншигчид өөрийн удирдлагатай тул давхардуулахгүй */}
        {!isImmersiveReader && (
          <ScrollToTopButton scrollerRef={mainRef} className={showTabBar ? "bottom-24 md:bottom-24 lg:bottom-8" : undefined} />
        )}
        {showTabBar && <MobileTabBar />}
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            key="app-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[90] flex justify-end bg-ink-950/75 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Цэс"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.25, ease: "easeOut" }}
              className="flex h-full w-[80%] max-w-[300px] flex-col bg-ink-900 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex shrink-0 items-center justify-between border-b border-ink-600/80 p-4">
                <HomeLogoLink />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-mist-400 hover:bg-ink-800 hover:text-mist-50"
                  aria-label="Хаах"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <div className="ce-scroll flex-1 overflow-y-auto">
                <AppNav onNavigate={() => setMobileMenuOpen(false)} />
              </div>
              <ShellFooter
                onNavigate={() => setMobileMenuOpen(false)}
                onLogout={() => {
                  setMobileMenuOpen(false);
                  setLogoutOpen(true);
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={logoutOpen}
        title="Системээс гарах уу?"
        description="Та одоо гарахдаа итгэлтэй байна уу?"
        confirmLabel="Гарах"
        cancelLabel="Болих"
        isLoading={loggingOut}
        onConfirm={handleLogoutConfirm}
        onCancel={() => {
          if (!loggingOut) setLogoutOpen(false);
        }}
      />
    </div>
  );
}
