// frontend/src/lib/app-routes.ts
// Нэвтэрсний дараах апп (app/(app)/*) — хэсэг бүрийн зочны хандалтын дүрэм нэг дор.
// (app)/layout.tsx нь эндээс уншиж зочныг хуудас руу оруулах / урилга харуулах / /login руу шилжүүлэхийг шийднэ;
// api.ts нь session дууссан үед зочноор үргэлжлүүлэх эсэхийг мөн эндээс шалгана.
import { BookOpen, Sparkles, type LucideIcon } from 'lucide-react';

/**
 * - `open`  — зочин хуудсыг шууд үзнэ (тоглоом, дүрэм, сонсох, leaderboard, өгүүллэгийн жагсаалт)
 * - `gated` — зочинд AppShell дотор тайлбар + бүртгүүлэх урилга (GuestGate) харагдана
 * - `login` — зочныг /login?next=… руу шилжүүлнэ (хувийн хуудсууд)
 */
export type AppRouteAccess = 'open' | 'gated' | 'login';

export type GuestGateCopy = {
  title: string;
  description: string;
  icon?: LucideIcon;
  points?: string[];
};

type AppRouteRule = {
  /** `/reading` — яг тэр зам; `/reading/*` — дэд замууд; `/rule/**` — өөрөө ба дэд замууд */
  pattern: string;
  access: AppRouteAccess;
  gate?: GuestGateCopy;
};

const READING_GATE: GuestGateCopy = {
  icon: BookOpen,
  title: 'Өгүүллэгийг бүртгүүлээд уншина',
  description: 'Өгүүллэгийн жагсаалтыг зочноор үзэж болно. Уншиж эхлэхийн тулд үнэгүй бүртгүүлээрэй.',
  points: [
    'Үг дээр дарж монгол орчуулга, дуудлагыг харна',
    'Хадгалсан үгээ тоглоомоор давтана',
    'Уншсан явц тань хадгалагдана',
  ],
};

const MBTI_GATE: GuestGateCopy = {
  icon: Sparkles,
  title: 'Зан чанарын тест',
  description: 'Зан чанарын төрлөө тодорхойлж, өөрт тохирох суралцах зөвлөмж аваарай. Үр дүн профайлд тань хадгалагдана.',
  points: ['Богино асуултууд', 'Зан чанарын төрөл, тайлбар', 'Суралцахад өгөх зөвлөмж'],
};

/** Эхний таарсан дүрэм үйлчилнэ — тодорхой замаа ерөнхийгөөс өмнө бич */
const APP_ROUTES: AppRouteRule[] = [
  { pattern: '/reading', access: 'open' },
  { pattern: '/reading/*', access: 'gated', gate: READING_GATE },
  { pattern: '/rule/**', access: 'open' },
  { pattern: '/listening/**', access: 'open' },
  { pattern: '/leaderboard/**', access: 'open' },
  { pattern: '/esh', access: 'open' },
  { pattern: '/esh/*', access: 'login' },
  // Online анги — жагсаалт/танилцуулгыг зочин үзнэ; элсэх, өрөөнд орох нь нэвтрэлт + төлбөр шаардана
  { pattern: '/online/**', access: 'open' },
  // Тоглоомууд: зочин 1 удаа туршина, эрхийг тоглоом өөрөө (useGamePlayAccess) шалгана
  { pattern: '/sentence-builder/**', access: 'open' },
  { pattern: '/type-rush/**', access: 'open' },
  { pattern: '/draw-guess/**', access: 'open' },
  { pattern: '/tug-of-war/**', access: 'open' },
  { pattern: '/mbti/**', access: 'gated', gate: MBTI_GATE },
  { pattern: '/dashboard/**', access: 'login' },
  { pattern: '/profile/**', access: 'login' },
  { pattern: '/billing/**', access: 'login' },
  { pattern: '/learning-style/**', access: 'login' },
];

function matches(pattern: string, path: string) {
  if (pattern.endsWith('/**')) {
    const base = pattern.slice(0, -3);
    return path === base || path.startsWith(`${base}/`);
  }
  if (pattern.endsWith('/*')) return path.startsWith(pattern.slice(0, -1)) && path.length > pattern.length - 1;
  return path === pattern;
}

/** Жагсаалтад байхгүй зам — хувийн гэж үзнэ (шинэ хуудас санамсаргүй нээлттэй болохгүй) */
export function resolveAppRoute(path: string): AppRouteRule {
  return APP_ROUTES.find((r) => matches(r.pattern, path)) ?? { pattern: path, access: 'login' };
}

/** Зочин үзэж болох (open эсвэл gated) хэсэг — session дуусахад /login руу шидэхгүй */
export function isGuestBrowsablePath(path: string) {
  return APP_ROUTES.some((r) => r.access !== 'login' && matches(r.pattern, path));
}
