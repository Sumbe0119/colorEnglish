// frontend/src/components/layout/app-shell.tsx
"use client";

import { useEffect, useState } from "react";
import { BrandLogo } from '@/components/ui/brand-logo';
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, Car, ChevronDown, Gamepad2, GraduationCap, Headphones, Library, LogOut, Menu, Palette, Puzzle, Settings, Swords, Trophy, UserRound, X } from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import { logout } from "@/lib/services";
import { clearOnboardingDraft } from "@/lib/onboarding-draft";
import { SubscriptionStatusBar } from "@/components/layout/subscription-status-bar";
import { LearningStyleReminder } from "@/components/layout/learning-style-reminder";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { GuestShellCta } from "@/components/layout/guest-shell-cta";
import { VipUpsellCard } from "@/components/billing/vip-upsell-card";
import { ThemeToggle } from "@/components/home/theme-toggle";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, clearSession } = useAuthStore();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const isStories = pathname === "/reading" || (pathname.startsWith("/reading/") && !pathname.startsWith("/reading/words"));
  const isMyWords = pathname.startsWith("/reading/words");
  const isTypeRush = pathname.startsWith("/type-rush");
  const isDrawGuess = pathname.startsWith("/draw-guess");
  const isSentenceBuilder = pathname.startsWith("/sentence-builder");
  const isTugOfWar = pathname.startsWith("/tug-of-war");
  const isListening = pathname.startsWith("/listening");
  const isLeaderboard = pathname.startsWith("/leaderboard");
  const isGames = isTypeRush || isDrawGuess || isSentenceBuilder || isTugOfWar || isListening || isLeaderboard;
  // "Тоглоомнууд" дэд цэс — тоглоомын хуудсан дээр байвал автоматаар нээлттэй
  const [gamesOpen, setGamesOpen] = useState(isGames);
  useEffect(() => {
    if (isGames) setGamesOpen(true);
  }, [isGames]);
  const isProfile = pathname.startsWith("/profile");
  const isRuleA2 = pathname.startsWith("/rule/a2");
  const isRuleB1 = pathname.startsWith("/rule/b1");
  const isRuleB2 = pathname.startsWith("/rule/b2");
  const isRuleC1 = pathname.startsWith("/rule/c1");
  const isRule = pathname.startsWith("/rule") && !isRuleA2 && !isRuleB1 && !isRuleB2 && !isRuleC1;
  // "Grammar" дэд цэс — дүрмийн хуудсан дээр байвал автоматаар нээлттэй
  const isGrammar = pathname.startsWith("/rule");
  const [grammarOpen, setGrammarOpen] = useState(isGrammar);
  useEffect(() => {
    if (isGrammar) setGrammarOpen(true);
  }, [isGrammar]);
  const grammarLinks = [
    { href: "/rule", code: "A1", label: "Анхан шат", active: isRule },
    { href: "/rule/a2", code: "A2", label: "Дунд анхан", active: isRuleA2 },
    { href: "/rule/b1", code: "B1", label: "Дунд шат", active: isRuleB1 },
    { href: "/rule/b2", code: "B2", label: "Ахисан дунд", active: isRuleB2 },
    { href: "/rule/c1", code: "C1", label: "Ахисан шат", active: isRuleC1 },
  ];
  const isAdmin = pathname.startsWith("/admin");
  const isImmersiveReader = /\/reading\/[^/]+\/read\//.test(pathname);
  const isStoryOverview = /^\/reading\/[^/]+$/.test(pathname);

  return (
    <div className="flex h-dvh overflow-hidden font-body text-mist-50">
      {/* Sidebar — viewport өндөртэй, контент scroll-оос тусдаа */}
      <aside className="ce-scroll hidden h-full w-[255px] shrink-0 flex-col overflow-y-auto border-r border-ink-600/80 bg-ink-900/90 backdrop-blur-sm lg:flex">
        <div className="shrink-0 border-b border-ink-600/80 p-5">
          <Link href="/dashboard" className="inline-flex" aria-label="Color English">
            <BrandLogo size="sm" priority />
          </Link>
          <p className="mt-3 text-xs text-mist-400">Reading — унших дадлага</p>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          <Link
            href="/reading"
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
              isStories ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Өгүүллэгүүд
          </Link>
          <Link
            href="/reading/words"
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
              isMyWords ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
            }`}
          >
            <Library className="h-4 w-4" />
            Цээжилсэн үгс
          </Link>
          <button
            type="button"
            onClick={() => setGamesOpen((o) => !o)}
            aria-expanded={gamesOpen}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
              isGames && !gamesOpen ? "bg-brand/20 text-brand shadow-glow" : isGames ? "text-brand" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
            }`}
          >
            <Gamepad2 className="h-4 w-4" />
            Тоглоомнууд
            <ChevronDown className={`ml-auto h-4 w-4 transition-transform ${gamesOpen ? "rotate-180" : ""}`} />
          </button>
          {gamesOpen && (
            <div className="ml-5 space-y-1 border-l border-ink-600/80 pl-2">
              <Link
                href="/type-rush"
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                  isTypeRush ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                }`}
              >
                <Car className="h-4 w-4" />
                Бичих уралдаан
              </Link>
              <Link
                href="/draw-guess"
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                  isDrawGuess ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                }`}
              >
                <Palette className="h-4 w-4" />
                Зураг таах
              </Link>
              <Link
                href="/sentence-builder"
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                  isSentenceBuilder ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                }`}
              >
                <Puzzle className="h-4 w-4" />
                Өгүүлбэр бүтээх
              </Link>
              <Link
                href="/tug-of-war"
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                  isTugOfWar ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                }`}
              >
                <Swords className="h-4 w-4" />
                Олс татах
              </Link>
              <Link
                href="/listening"
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                  isListening ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                }`}
              >
                <Headphones className="h-4 w-4" />
                Сонсох
              </Link>
              <Link
                href="/leaderboard"
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                  isLeaderboard ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                }`}
              >
                <Trophy className="h-4 w-4" />
                Leaderboard
              </Link>
            </div>
          )}
          <button
            type="button"
            onClick={() => setGrammarOpen((o) => !o)}
            aria-expanded={grammarOpen}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
              isGrammar && !grammarOpen ? "bg-brand/20 text-brand shadow-glow" : isGrammar ? "text-brand" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
            }`}
          >
            <GraduationCap className="h-4 w-4" />
            Grammar
            <ChevronDown className={`ml-auto h-4 w-4 transition-transform ${grammarOpen ? "rotate-180" : ""}`} />
          </button>
          {grammarOpen && (
            <div className="ml-5 space-y-1 border-l border-ink-600/80 pl-2">
              {grammarLinks.map((g) => (
                <Link
                  key={g.href}
                  href={g.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                    g.active ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                  }`}
                >
                  <span className="w-6 font-mono text-xs font-semibold">{g.code}</span>
                  {g.label}
                </Link>
              ))}
            </div>
          )}
          {user && (
            <Link
              href="/profile"
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                isProfile ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
              }`}
            >
              <UserRound className="h-4 w-4" />
              Профайл
            </Link>
          )}
          {(user?.role === "ADMIN" || user?.role === "EDITOR") && (
            <Link
              href="/admin"
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                isAdmin ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
              }`}
            >
              <Settings className="h-4 w-4" />
              Admin
            </Link>
          )}
        </nav>

        <div className="mt-auto shrink-0 border-t border-ink-600/80 p-4">
          {/* Өнгөний горим — цайвар / бараан / системийн */}
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-mist-400">Өнгө</span>
            <ThemeToggle />
          </div>
          {user ? (
            <>
              <VipUpsellCard />
              <Link href="/profile" className="mb-3 block rounded-lg p-1 hover:bg-ink-800/80">
                <p className="truncate text-sm font-medium text-mist-100">{user.firstName ?? "Хэрэглэгч"}</p>
                <p className="truncate text-xs text-mist-400">{user.email}</p>
              </Link>
              <button
                onClick={() => setLogoutOpen(true)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-mist-400 hover:bg-ink-800 hover:text-mist-50"
              >
                <LogOut className="h-4 w-4" /> Гарах
              </button>
            </>
          ) : (
            <GuestShellCta next={pathname} />
          )}
        </div>
      </aside>

      {/* Баруун багана — header бэхлэгдсэн, зөвхөн main scroll хийнэ */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {!isImmersiveReader && (
          <div className="shrink-0 border-b border-ink-600/80 bg-ink-900/95 backdrop-blur-md">
            <header className="flex items-center gap-3 px-4 py-3 lg:hidden">
              {isStoryOverview ? (
                <Link href="/reading" className="inline-flex min-w-0 items-center gap-2 text-sm text-mist-400 hover:text-mist-50">
                  <ArrowLeft className="h-4 w-4 shrink-0" />
                  <span className="truncate">Бүх өгүүллэг</span>
                </Link>
              ) : (
                <BrandLogo size="sm" />
              )}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="ml-auto rounded-lg p-1.5 text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                aria-label="Цэс нээх"
              >
                <Menu className="h-5 w-5" />
              </button>
            </header>

            {isStoryOverview && (
              <div className="hidden border-b border-ink-600/60 px-4 py-2.5 sm:px-6 md:px-10 lg:block lg:px-10">
                <div className="mx-auto max-w-6xl">
                  <Link href="/reading" className="inline-flex items-center gap-2 text-sm text-mist-400 hover:text-mist-50">
                    <ArrowLeft className="h-4 w-4" /> Бүх өгүүллэг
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
          className={`ce-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto ${isImmersiveReader ? "p-0 md:p-10" : "p-4 sm:p-6 md:p-10"}`}
        >
          <div className={`mx-auto ${isImmersiveReader ? "max-w-none md:max-w-6xl" : "max-w-6xl"}`}>{children}</div>
        </main>
      </div>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-[90] flex justify-end bg-ink-950/75 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="flex h-full w-[80%] max-w-[300px] flex-col bg-ink-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex shrink-0 items-center justify-between border-b border-ink-600/80 p-4">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-mist-400 hover:bg-ink-800 hover:text-mist-50"
                aria-label="Хаах"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              <Link
                href="/reading"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  isStories ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                }`}
              >
                <BookOpen className="h-4 w-4" />
                Өгүүллэгүүд
              </Link>
              <Link
                href="/reading/words"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  isMyWords ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                }`}
              >
                <Library className="h-4 w-4" />
                Цээжилсэн үгс
              </Link>

              <button
                type="button"
                onClick={() => setGamesOpen((o) => !o)}
                aria-expanded={gamesOpen}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  isGames && !gamesOpen ? "bg-brand/20 text-brand shadow-glow" : isGames ? "text-brand" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                }`}
              >
                <Gamepad2 className="h-4 w-4" />
                Тоглоомнууд
                <ChevronDown className={`ml-auto h-4 w-4 transition-transform ${gamesOpen ? "rotate-180" : ""}`} />
              </button>
              {gamesOpen && (
                <div className="ml-5 space-y-1 border-l border-ink-600/80 pl-2">
                  <Link
                    href="/type-rush"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                      isTypeRush ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                    }`}
                  >
                    <Car className="h-4 w-4" />
                    Бичих уралдаан
                  </Link>
                  <Link
                    href="/draw-guess"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                      isDrawGuess ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                    }`}
                  >
                    <Palette className="h-4 w-4" />
                    Зураг таах
                  </Link>
                  <Link
                    href="/sentence-builder"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                      isSentenceBuilder ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                    }`}
                  >
                    <Puzzle className="h-4 w-4" />
                    Өгүүлбэр бүтээх
                  </Link>
                  <Link
                    href="/tug-of-war"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                      isTugOfWar ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                    }`}
                  >
                    <Swords className="h-4 w-4" />
                    Олс татах
                  </Link>
                  <Link
                    href="/listening"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                      isListening ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                    }`}
                  >
                    <Headphones className="h-4 w-4" />
                    Сонсох
                  </Link>
                  <Link
                    href="/leaderboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                      isLeaderboard ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                    }`}
                  >
                    <Trophy className="h-4 w-4" />
                    Leaderboard
                  </Link>
                </div>
              )}

              <button
                type="button"
                onClick={() => setGrammarOpen((o) => !o)}
                aria-expanded={grammarOpen}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  isGrammar && !grammarOpen ? "bg-brand/20 text-brand shadow-glow" : isGrammar ? "text-brand" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                }`}
              >
                <GraduationCap className="h-4 w-4" />
                Grammar
                <ChevronDown className={`ml-auto h-4 w-4 transition-transform ${grammarOpen ? "rotate-180" : ""}`} />
              </button>
              {grammarOpen && (
                <div className="ml-5 space-y-1 border-l border-ink-600/80 pl-2">
                  {grammarLinks.map((g) => (
                    <Link
                      key={g.href}
                      href={g.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                        g.active ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                      }`}
                    >
                      <span className="w-6 font-mono text-xs font-semibold">{g.code}</span>
                      {g.label}
                    </Link>
                  ))}
                </div>
              )}

              {user && (
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                    isProfile ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                  }`}
                >
                  <UserRound className="h-4 w-4" />
                  Профайл
                </Link>
              )}
              {(user?.role === "ADMIN" || user?.role === "EDITOR") && (
                <Link
                  href="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                    isAdmin ? "bg-brand/20 text-brand shadow-glow" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50"
                  }`}
                >
                  <Settings className="h-4 w-4" />
                  Admin
                </Link>
              )}
            </nav>

            <div className="mt-auto shrink-0 border-t border-ink-600/80 p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-mist-400">Өнгө</span>
                <ThemeToggle />
              </div>
              {user ? (
                <>
                  <VipUpsellCard onNavigate={() => setMobileMenuOpen(false)} />
                  <Link href="/profile" onClick={() => setMobileMenuOpen(false)} className="mb-3 block rounded-lg p-1 hover:bg-ink-800/80">
                    <p className="truncate text-sm font-medium text-mist-100">{user.firstName ?? "Хэрэглэгч"}</p>
                    <p className="truncate text-xs text-mist-400">{user.email}</p>
                  </Link>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setLogoutOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-mist-400 hover:bg-ink-800 hover:text-mist-50"
                  >
                    <LogOut className="h-4 w-4" /> Гарах
                  </button>
                </>
              ) : (
                <GuestShellCta next={pathname} onNavigate={() => setMobileMenuOpen(false)} />
              )}
            </div>
          </div>
        </div>
      )}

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
