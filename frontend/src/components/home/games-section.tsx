import Link from "next/link";
import { ArrowRight, Brush, Headphones, Keyboard, Puzzle, Trophy, Users, type LucideIcon } from "lucide-react";

type Game = {
  icon: LucideIcon;
  title: string;
  desc: string;
  tag: string;
  href: string;
  /** subject/verb/object/modifier өнгөний систем */
  tile: string;
};

/** Апп доторх бодит тоглоомууд (lib/games-services GAME_LABELS) */
const GAMES: Game[] = [
  {
    icon: Keyboard,
    title: "Бичих уралдаан",
    desc: "Англи үгсийг хурдан, зөв бичиж бусадтай уралдана.",
    tag: "5 хүртэл хүн · WPM",
    href: "/type-rush",
    tile: "border-subject/50 bg-subject/15 text-subject",
  },
  {
    icon: Puzzle,
    title: "Өгүүлбэр бүтээх",
    desc: "Үгсийг зөв дараалалд оруулж өгүүлбэрийн бүтцийг бататгана.",
    tag: "Ганцаараа",
    href: "/sentence-builder",
    tile: "border-verb/50 bg-verb/15 text-verb",
  },
  {
    icon: Brush,
    title: "Зураг таах",
    desc: "Найзынхаа зурсан зургаар англи үгийг таана.",
    tag: "Онлайн өрөө",
    href: "/draw-guess",
    tile: "border-modifier/50 bg-modifier/15 text-modifier",
  },
  {
    icon: Users,
    title: "Олс татах",
    desc: "Найзтайгаа нүүр тулж, англи хэлээрээ олс татаж өрсөлдөнө.",
    tag: "1 vs 1 онлайн",
    href: "/tug-of-war",
    tile: "border-object/50 bg-object/15 text-object",
  },
  {
    icon: Headphones,
    title: "Сонсох",
    desc: "Бодит ярианаас сонгосон үгээ сонсох бүртээ таньж дасгална.",
    tag: "Ганцаараа",
    href: "/listening",
    tile: "border-brand/50 bg-brand/15 text-brand",
  },
];

/** "Тоглож байгаад сур" — тоглоомууд + leaderboard */
export function GamesSection() {
  return (
    <section id="games" className="border-t border-ink-700 px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-brand">Тоглоомууд</p>
        <h2 className="mb-4 text-balance font-display text-3xl font-extrabold text-mist-50 md:text-4xl">Тоглож байгаад сурна</h2>
        <p className="mb-12 max-w-xl text-pretty text-mist-300">
          Шинэ үгээ цээжлэх гэж зовохгүй. Тоглоом бүр оноотой, leaderboard дээр бусадтай өрсөлдөнө.
        </p>

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map(({ icon: Icon, ...g }) => (
            <li key={g.href}>
              <Link href={g.href} className="card-chunky group flex h-full items-start gap-4 p-5 transition-colors hover:border-ink-500">
                <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-b-4 ${g.tile}`}>
                  <Icon className="h-7 w-7" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-lg font-extrabold text-mist-50">{g.title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-mist-300">{g.desc}</span>
                  <span className="mt-3 inline-block rounded-lg bg-ink-700 px-2 py-0.5 text-xs font-bold text-mist-200">{g.tag}</span>
                </span>
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/leaderboard"
              className="group flex h-full flex-col justify-between gap-4 rounded-3xl border-2 border-b-[5px] border-modifier/50 bg-modifier/10 p-5 transition-colors hover:bg-modifier/15"
            >
              <span className="flex items-center gap-3">
                <Trophy className="h-8 w-8 text-modifier" aria-hidden />
                <span className="font-display text-lg font-extrabold text-mist-50">Leaderboard</span>
              </span>
              <span className="text-sm leading-relaxed text-mist-200">Тоглоом бүрийн шилдэг оноог харж, өөрийн байраа ахиулаарай.</span>
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-modifier">
                Leaderboard үзэх <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
