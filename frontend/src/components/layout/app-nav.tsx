// frontend/src/components/layout/app-nav.tsx
// AppShell-ийн цэс — sidebar (lg+) болон mobile drawer хоёулаа энэ нэг тохиргоогоор зурна.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Car,
  ChevronDown,
  ClipboardCheck,
  Compass,
  Gamepad2,
  GraduationCap,
  Headphones,
  LayoutDashboard,
  Library,
  FileCheck2,
  MonitorPlay,
  Palette,
  Puzzle,
  Settings,
  Sparkles,
  Swords,
  Trophy,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useOnlineEnrollmentOpen } from "@/lib/use-online-enrollment-open";
import { useAuthStore } from "@/store/auth-store";
import { cn } from "@/lib/utils";

type NavLink = {
  href: string;
  label: string;
  icon?: LucideIcon;
  /** Grammar дэд цэсэнд icon-ы оронд түвшний код */
  code?: string;
  isActive: (pathname: string) => boolean;
  /** true — зөвхөн нэвтэрсэн хэрэглэгчид */
  auth?: boolean;
};

type NavGroup = { id: string; label: string; icon: LucideIcon; links: NavLink[] };

type NavItem = ({ kind: "link" } & NavLink) | ({ kind: "group" } & NavGroup);

const startsWith = (prefix: string) => (p: string) => p === prefix || p.startsWith(`${prefix}/`);

const GRAMMAR_LINKS: NavLink[] = [
  { href: "/rule", code: "A1", label: "Анхан шат", isActive: (p) => startsWith("/rule")(p) && !/^\/rule\/(a2|b1|b2|c1)/.test(p) },
  { href: "/rule/a2", code: "A2", label: "Дунд анхан", isActive: startsWith("/rule/a2") },
  { href: "/rule/b1", code: "B1", label: "Дунд шат", isActive: startsWith("/rule/b1") },
  { href: "/rule/b2", code: "B2", label: "Ахисан дунд", isActive: startsWith("/rule/b2") },
  { href: "/rule/c1", code: "C1", label: "Ахисан шат", isActive: startsWith("/rule/c1") },
];

export const GAME_LINKS: NavLink[] = [
  { href: "/sentence-builder", label: "Өгүүлбэр бүтээх", icon: Puzzle, isActive: startsWith("/sentence-builder") },
  { href: "/type-rush", label: "Бичих уралдаан", icon: Car, isActive: startsWith("/type-rush") },
  { href: "/tug-of-war", label: "Олс татах", icon: Swords, isActive: startsWith("/tug-of-war") },
  { href: "/draw-guess", label: "Зураг таах", icon: Palette, isActive: startsWith("/draw-guess") },
  { href: "/listening", label: "Сонсох", icon: Headphones, isActive: startsWith("/listening") },
  { href: "/leaderboard", label: "Тэргүүлэгчид", icon: Trophy, isActive: startsWith("/leaderboard") },
];

const DISCOVER_LINKS: NavLink[] = [
  // Түвшин тогтоох тест нь AppShell-ээс гадуур бүтэн дэлгэцээр нээгдэнэ
  { href: "/placement-test", label: "Түвшин тогтоох тест", icon: ClipboardCheck, isActive: startsWith("/placement-test") },
  { href: "/learning-style", label: "Суралцах арга барил", icon: Compass, isActive: startsWith("/learning-style"), auth: true },
  { href: "/mbti", label: "Зан чанарын тест", icon: Sparkles, isActive: startsWith("/mbti") },
];

const NAV: NavItem[] = [
  { kind: "link", href: "/dashboard", label: "Миний самбар", icon: LayoutDashboard, isActive: startsWith("/dashboard"), auth: true },
  { kind: "group", id: "grammar", label: "Дүрмийн хичээл", icon: GraduationCap, links: GRAMMAR_LINKS },
  {
    kind: "link",
    href: "/reading",
    label: "Өгүүллэгүүд",
    icon: BookOpen,
    isActive: (p) => startsWith("/reading")(p) && !p.startsWith("/reading/words"),
  },
  { kind: "link", href: "/reading/words", label: "Цээжилсэн үгс", icon: Library, isActive: startsWith("/reading/words") },
  { kind: "link", href: "/esh", label: "ЭЕШ бэлтгэл", icon: FileCheck2, isActive: startsWith("/esh") },
  { kind: "link", href: "/online", label: "Онлайн анги", icon: MonitorPlay, isActive: startsWith("/online") },
  { kind: "group", id: "games", label: "Тоглоомууд", icon: Gamepad2, links: GAME_LINKS },
  { kind: "group", id: "discover", label: "Өөрийгөө таних", icon: Sparkles, links: DISCOVER_LINKS },
  { kind: "link", href: "/profile", label: "Профайл", icon: UserRound, isActive: startsWith("/profile"), auth: true },
];

const ADMIN_LINK: NavLink = { href: "/admin", label: "Admin", icon: Settings, isActive: startsWith("/admin") };

const itemClass = (active: boolean, nested = false) =>
  cn(
    "flex items-center gap-3 rounded-xl px-3 text-sm transition-colors",
    nested ? "min-h-11 py-2" : "min-h-11 py-2.5",
    active ? "bg-brand/10 font-bold text-subject" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50",
  );

type NavLinkItemProps = {
  link: NavLink;
  pathname: string;
  nested?: boolean;
  /** Онлайн ангийн элсэлт нээлттэй — гялтганасан туяа, тэмдэг харуулна */
  enrolling?: boolean;
  onNavigate?: () => void;
};

function NavLinkItem({ link, pathname, nested, enrolling, onNavigate }: NavLinkItemProps) {
  const active = link.isActive(pathname);
  const Icon = link.icon;
  return (
    <Link
      href={link.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(itemClass(active, nested), enrolling && "relative overflow-hidden", enrolling && !active && "bg-brand/10 text-mist-50")}
    >
      {Icon ? <Icon className="h-4 w-4" aria-hidden /> : <span className="w-6 font-mono text-xs font-semibold">{link.code}</span>}
      {link.label}
      {enrolling && (
        <>
          <span className="ml-auto rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-bold text-success">
            Элсэлт<span className="sr-only"> нээлттэй</span>
          </span>
          <span
            className="pointer-events-none absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-brand/30 to-transparent"
            aria-hidden
          />
        </>
      )}
    </Link>
  );
}

function NavGroupItem({ group, pathname, onNavigate }: { group: NavGroup; pathname: string; onNavigate?: () => void }) {
  const hasActive = group.links.some((l) => l.isActive(pathname));
  // Идэвхтэй хуудас доторх бүлэг автоматаар нээлттэй
  const [open, setOpen] = useState(hasActive);
  useEffect(() => {
    if (hasActive) setOpen(true);
  }, [hasActive]);
  const Icon = group.icon;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
          hasActive && !open ? "bg-brand/20 text-brand shadow-glow" : hasActive ? "text-brand" : "text-mist-300 hover:bg-ink-800 hover:text-mist-50",
        )}
      >
        <Icon className="h-4 w-4" aria-hidden />
        {group.label}
        <ChevronDown className={cn("ml-auto h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="ml-5 space-y-1 border-l border-ink-600/80 pl-2">
          {group.links.map((link) => (
            <NavLinkItem key={link.href} link={link} pathname={pathname} nested onNavigate={onNavigate} />
          ))}
        </div>
      )}
    </>
  );
}

/** AppShell-ийн үндсэн цэс */
export function AppNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const enrollmentOpen = useOnlineEnrollmentOpen();
  const isStaff = user?.role === "ADMIN" || user?.role === "EDITOR";
  const visible = (l: NavLink) => !l.auth || Boolean(user);

  return (
    <nav className="space-y-1 p-3" aria-label="Үндсэн цэс">
      {NAV.map((item) =>
        item.kind === "link" ? (
          visible(item) && (
            <NavLinkItem
              key={item.href}
              link={item}
              pathname={pathname}
              enrolling={item.href === "/online" && enrollmentOpen}
              onNavigate={onNavigate}
            />
          )
        ) : (
          <NavGroupItem key={item.id} group={{ ...item, links: item.links.filter(visible) }} pathname={pathname} onNavigate={onNavigate} />
        ),
      )}
      {isStaff && <NavLinkItem link={ADMIN_LINK} pathname={pathname} onNavigate={onNavigate} />}
    </nav>
  );
}

/** Mobile header-т харуулах одоогийн хэсгийн нэр */
export function appSectionTitle(pathname: string): string {
  const level = /^\/rule\/(a2|b1|b2|c1)/.exec(pathname)?.[1];
  if (pathname === "/rule" || pathname.startsWith("/rule/")) return `Дүрэм · ${level ? level.toUpperCase() : "A1"}`;
  const game = GAME_LINKS.find((l) => l.isActive(pathname));
  if (game) return game.label;
  const discover = DISCOVER_LINKS.find((l) => l.isActive(pathname));
  if (discover) return discover.label;
  if (pathname.startsWith("/billing")) return "VIP ба төлбөр";
  for (const item of NAV) if (item.kind === "link" && item.isActive(pathname)) return item.label;
  return "ColorEnglish";
}
