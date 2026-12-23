import {
  BookOpen,
  Brain,
  Brush,
  ClipboardCheck,
  CircleHelp,
  FileUser,
  Gamepad2,
  GraduationCap,
  Headphones,
  Keyboard,
  Library,
  FileCheck2,
  MonitorPlay,
  Puzzle,
  Route,
  Sparkles,
  Tag,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";

export type HomeNavItem = { href: string; label: string; desc?: string; icon?: LucideIcon };
export type HomeNavGroup = { id: string; label: string; items: HomeNavItem[] };

/** Түвшний товчлол (CEFR) — header-ийн "Түвшин" цэс, footer-т */
export const HOME_LEVEL_LINKS: { code: string; name: string; href: string }[] = [
  { code: "A1", name: "Анхан шат", href: "/rule" },
  { code: "A2", name: "Дунд анхан", href: "/rule/a2" },
  { code: "B1", name: "Дунд шат", href: "/rule/b1" },
  { code: "B2", name: "Ахисан дунд", href: "/rule/b2" },
  { code: "C1", name: "Ахисан шат", href: "/rule/c1" },
];

/** Нийтийн хуудсуудын header (mega menu), mobile цэс, footer — нэг эх сурвалж (app/(site)/*) */
export const HOME_NAV_GROUPS: HomeNavGroup[] = [
  {
    id: "learn",
    label: "Сургалт",
    items: [
      { href: "/reading", label: "Өгүүллэг унших", desc: "Үг дээр дарж орчуулга, дуудлага", icon: BookOpen },
      { href: "/listening", label: "Сонсох дасгал", desc: "Бодит ярианы богино бичлэг", icon: Headphones },
      { href: "/rule", label: "Дүрмийн хичээл", desc: "A1–C1, монгол тайлбартай", icon: GraduationCap },
      { href: "/reading/words", label: "Цээжилсэн үгс", desc: "Хадгалсан үгээ давтах", icon: Library },
      { href: "/esh", label: "ЭЕШ бэлтгэл", desc: "Англи хэлний сорил, монгол тайлбар", icon: FileCheck2 },
      { href: "/online", label: "Online анги", desc: "Багштай шууд хичээллэх анги", icon: MonitorPlay },
    ],
  },
  {
    id: "games",
    label: "Тоглоом",
    items: [
      { href: "/games", label: "Бүх тоглоом", desc: "Тоглоомууд ба хамт олон", icon: Gamepad2 },
      { href: "/type-rush", label: "Бичих уралдаан", desc: "5 хүртэл хүнтэй онлайн", icon: Keyboard },
      { href: "/sentence-builder", label: "Өгүүлбэр бүтээх", desc: "Бүтцээ бататга", icon: Puzzle },
      { href: "/draw-guess", label: "Зураг таах", desc: "Найзуудтайгаа", icon: Brush },
      { href: "/tug-of-war", label: "Олс татах", desc: "1 vs 1 онлайн", icon: Users },
      { href: "/leaderboard", label: "Leaderboard", desc: "Шилдэг тоглогчид", icon: Trophy },
    ],
  },
  {
    id: "levels",
    label: "Түвшин",
    items: [
      { href: "/placement-test", label: "Түвшин тогтоох тест", desc: "Нэвтрэхгүйгээр, 15 орчим минут", icon: ClipboardCheck },
      { href: "/levels", label: "Түвшний зам", desc: "A1-ээс C1 хүртэл юу сурах вэ", icon: Sparkles },
    ],
  },
  {
    id: "discover",
    label: "Өөрийгөө таних",
    items: [
      { href: "/discover", label: "Суралцах арга барил", desc: "Харах, сонсох, унших, хийх — аль нь вэ", icon: Brain },
      { href: "/mbti", label: "Зан чанарын тест", desc: "Таны зан чанарын төрөл", icon: Sparkles },
    ],
  },
  {
    id: "more",
    label: "Бусад",
    items: [
      { href: "/#method", label: "Арга барил", desc: "Нэг хичээл хэрхэн явагддаг вэ", icon: Route },
      { href: "/pricing", label: "Үнэ", desc: "Багцууд, өдөрт ногдох үнэ", icon: Tag },
      { href: "/faq", label: "Асуулт хариулт", desc: "Түгээмэл асуултууд", icon: CircleHelp },
      { href: "/teacher-cv", label: "Багшаар CV илгээх", desc: "Бидэнтэй хамт заах", icon: FileUser },
    ],
  },
];
