import Link from "next/link";
import { ArrowRight, BookOpen, Gamepad2, GraduationCap, Headphones, type LucideIcon } from "lucide-react";
import { GAME_COUNT, TOTAL_GRAMMAR_RULES } from "@/components/home/grammar-levels";

type Module = {
  icon: LucideIcon;
  en: string;
  mn: string;
  desc: string;
  points: string[];
  href: string;
  cta: string;
  /** subject/verb/object/modifier өнгөний систем */
  accent: string;
  dot: string;
};

const MODULES: Module[] = [
  {
    icon: BookOpen,
    en: "Reading",
    mn: "Өгүүллэг унших",
    desc: "Spider-Man, Jumanji, Alice in Wonderland зэрэг өгүүллэгийг бүлэг бүлгээр нь уншина.",
    points: ["Үг дээр дарж монгол орчуулга харах", "Өгүүлбэрийн бүтэц өнгөөр ялгагдана", "Өгүүлбэр бүрийг дуудлагатай сонсох"],
    href: "/reading",
    cta: "Өгүүллэгүүдийг үзэх",
    accent: "text-verb border-verb/40 bg-verb/10",
    dot: "bg-verb",
  },
  {
    icon: Headphones,
    en: "Listening",
    mn: "Сонсох дасгал",
    desc: "Богино ярилцлага, подкаст, илтгэлээс сонгосон үгээ сонсох бүртээ таньж дасгална.",
    points: ["Бодит ярианы бичлэг", "Үг бүрийн орчуулга, дуудлага", "Түвшнээр ангилсан клипүүд"],
    href: "/listening",
    cta: "Сонсох дасгал эхлэх",
    accent: "text-object border-object/40 bg-object/10",
    dot: "bg-object",
  },
  {
    icon: GraduationCap,
    en: "Grammar",
    mn: "Дүрмийн хичээл",
    desc: `A1-ээс C1 хүртэлх ${TOTAL_GRAMMAR_RULES} дүрмийг монгол тайлбар, өнгөт жишээтэйгээр үзнэ.`,
    points: ["Монгол хэлтэй харьцуулсан тайлбар", "Түгээмэл алдаа ба зөв хэлбэр", "Дүрэм бүрийн дараа шалгалт"],
    href: "/rule",
    cta: "Дүрмийн хичээлүүд",
    accent: "text-subject border-subject/40 bg-subject/10",
    dot: "bg-subject",
  },
  {
    icon: Gamepad2,
    en: "Vocabulary",
    mn: "Үгийн сан + тоглоом",
    desc: `Уншиж байхдаа хадгалсан үгээ ${GAME_COUNT} төрлийн тоглоомоор бататгана.`,
    points: ["Бичих уралдаан, Өгүүлбэр бүтээх", "Зураг таах, Олс татах", "Leaderboard дээр өрсөлдөх"],
    href: "/reading/words",
    cta: "Цээжилсэн үгс",
    accent: "text-modifier border-modifier/40 bg-modifier/10",
    dot: "bg-modifier",
  },
];

/** Сургалтын хөтөлбөр — апп доторх бодит модулиуд */
export function CurriculumSection() {
  return (
    <section id="curriculum" className="border-t border-ink-700 bg-ink-900 px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-brand">Сургалтын хөтөлбөр</p>
        <h2 className="mb-4 text-balance font-display text-3xl font-extrabold text-mist-50 md:text-4xl">
          Унших, сонсох, дүрэм, үгийн сан — нэг дор
        </h2>
        <p className="mb-12 max-w-xl text-pretty text-mist-300">Та завгүй байсан ч болно, өдөрт 10 минут зарцуулахад л хангалттай.</p>

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map(({ icon: Icon, ...m }) => (
            <li key={m.en}>
              <Link
                href={m.href}
                className="card-chunky group flex h-full flex-col p-5 transition-colors hover:border-ink-500"
              >
                <span className="flex items-center justify-between">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl border ${m.accent}`}>
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="font-mono text-xs uppercase tracking-wider text-mist-400">{m.en}</span>
                </span>
                <span className="mt-5 block font-display text-lg font-semibold text-mist-50">{m.mn}</span>
                <span className="mt-2 block text-sm leading-relaxed text-mist-300">{m.desc}</span>
                <span className="mt-4 block space-y-2">
                  {m.points.map((p) => (
                    <span key={p} className="flex gap-2 text-sm text-mist-300">
                      <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${m.dot}`} aria-hidden />
                      {p}
                    </span>
                  ))}
                </span>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-medium text-brand">
                  {m.cta}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
