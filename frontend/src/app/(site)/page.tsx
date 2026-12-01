// frontend/src/app/(site)/page.tsx
// Нүүр хуудас — зөвхөн гол мэдээлэл: hero, сургалтын хөтөлбөр, арга барил, үнэ, CTA.
// Тоглоом, түвшний зам, суралцах арга барил, FAQ нь тусдаа хуудсанд (header / footer цэсээр) — app/(site)/*
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CurriculumSection } from "@/components/home/curriculum-section";
import { HeroSentenceDemo } from "@/components/home/hero-sentence-demo";
import { GAME_COUNT, TOTAL_GRAMMAR_RULES } from "@/components/home/grammar-levels";
import { PlacementHeroCta } from "@/components/home/placement-hero-cta";
import { HomePricingSection } from "@/components/home/home-pricing-section";
import { RegisteredUsersStat } from "@/components/home/registered-users-stat";

export const metadata: Metadata = {
  title: "ColorEnglish — Англи хэлийг өнгөөр нь ойлго",
};

const STAT_TILE = "flex flex-col-reverse rounded-2xl border-2 border-ink-700 bg-ink-900/80 px-3 py-3 text-center";

const HERO_STATS = [
  { value: "5", label: "түвшин, A1-ээс C1" },
  { value: String(TOTAL_GRAMMAR_RULES), label: "дүрмийн хичээл" },
  { value: String(GAME_COUNT), label: "сургалтын тоглоом" },
];

/** Алхам бүрийн дугаарын өнгө — өгүүлбэрийн гишүүдийн өнгөний систем */
const STEP_TONES = [
  "border-verb/60 bg-verb/15 text-verb",
  "border-subject/60 bg-subject/15 text-subject",
  "border-object/60 bg-object/15 text-object",
  "border-modifier/60 bg-modifier/15 text-modifier",
];

/** Нэг хичээлийн урсгал — апп доторх бодит алхмууд */
const LESSON_STEPS = [
  { title: "Унших", en: "Read", body: "Түвшиндээ тохирсон өгүүллэгийг бүлэг бүлгээр нь уншина." },
  { title: "Ойлгох", en: "Understand", body: "Өгүүлбэрийн гишүүд өнгөөр ялгагдаж, үг дээр дарахад монгол орчуулга гарна." },
  { title: "Сонсох", en: "Listen", body: "Үг, өгүүлбэрийн дуудлагыг сонсож, чихээ дасгана." },
  { title: "Бататгах", en: "Practice", body: "Шинэ үгээ тоглоом, шалгалтаар бататгана. Дүрэм нүдэх шаардлагагүй." },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden px-6 pb-20 pt-14 lg:pb-24 lg:pt-20">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -top-20 left-1/4 h-[420px] w-[620px] rounded-full bg-brand/10 blur-[120px]" />
          <div className="absolute right-0 top-40 h-[320px] w-[420px] rounded-full bg-verb/10 blur-[120px]" />
        </div>
        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.05fr_1fr]">
          {/* Зүүн: гарчиг, CTA, тоон үзүүлэлт */}
          <div className="text-center lg:text-left">
            <h1 className="mb-6 text-balance font-display text-4xl font-extrabold leading-[1.1] text-mist-50 [overflow-wrap:break-word] sm:text-5xl lg:text-[3.5rem]">
              Сонирхолтой <span className="text-verb">өгүүллэгүүд</span> уншиж, <span className="text-brand">өгүүлбэрийн бүтцийг</span> ойлгоно
            </h1>
            <p className="mx-auto mb-9 max-w-xl text-pretty text-lg leading-relaxed text-mist-300 lg:mx-0">
              Хэн ч Англи хэлийг төгс эзэмшиж чадна. Өдөрт 10 минут, монгол тайлбартай, тоглоом шиг хичээлүүд.
            </p>
            <PlacementHeroCta />
            <dl className="mx-auto mt-10 grid max-w-lg grid-cols-2 gap-3 sm:grid-cols-4 lg:mx-0">
              <RegisteredUsersStat className={STAT_TILE} />
              {HERO_STATS.map((s) => (
                <div key={s.label} className={STAT_TILE}>
                  <dt className="mt-0.5 text-xs leading-snug text-mist-400">{s.label}</dt>
                  <dd className="font-display text-2xl font-extrabold tabular-nums text-mist-50">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Баруун: апп-ын дэлгэц доторх жишээ хичээл */}
          <div className="relative mx-auto w-full max-w-[440px]">
            <div className="rounded-[2.75rem] border-[10px] border-ink-700 bg-ink-900 p-4 shadow-2xl shadow-ink-500/40 sm:p-5">
              {/* Хичээлийн явцын мөр */}
              <div className="mb-5 flex items-center gap-3" aria-hidden>
                <span className="h-4 flex-1 overflow-hidden rounded-full bg-ink-700">
                  <span className="block h-full w-3/4 rounded-full bg-object" />
                </span>
                <span className="font-display text-sm font-extrabold text-object">3/4</span>
              </div>
              <HeroSentenceDemo bare />
            </div>
            {/* Хөвөгч chip-үүд — доорх хэсгүүдэд дэлгэрэнгүй бий тул чимэглэл */}
            <span
              aria-hidden
              className="absolute -left-8 -top-5 hidden rotate-[-6deg] rounded-2xl border-2 border-b-4 border-modifier/50 bg-ink-900 px-3 py-2 font-display text-sm font-extrabold text-modifier sm:block"
            >
              🏆 Leaderboard
            </span>
            <span
              aria-hidden
              className="absolute -bottom-5 -right-6 hidden rotate-[5deg] rounded-2xl border-2 border-b-4 border-object/50 bg-ink-900 px-3 py-2 font-display text-sm font-extrabold text-object sm:block"
            >
              🔊 Дуудлагатай
            </span>
          </div>
        </div>
      </section>

      {/* Сургалтын хөтөлбөр — Reading / Listening / Grammar / Vocabulary */}
      <CurriculumSection />

      {/* Method — нэг хичээлийн урсгал */}
      <section id="method" className="border-t border-ink-700 px-6 py-24">
        <div className="mx-auto max-w-6xl">
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-brand">Арга барил</p>
          <h2 className="mb-4 text-balance font-display text-3xl font-extrabold text-mist-50 md:text-4xl">Дүрэм цээжлэхгүй өгүүлбэрийн бүтцийг ойлгоно</h2>
          <p className="mb-12 max-w-xl text-pretty text-mist-300">Нэг хичээл ийм 4 алхмаар явагдана.</p>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LESSON_STEPS.map((s, i) => (
              <li key={s.title} className="card-chunky p-6">
                <div className="mb-5 flex items-center gap-3">
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-full border-2 border-b-4 font-display text-lg font-extrabold ${STEP_TONES[i % STEP_TONES.length]}`}
                  >
                    {i + 1}
                  </span>
                  <span className="font-mono text-xs uppercase tracking-wider text-mist-400">{s.en}</span>
                </div>
                <h3 className="mb-2 font-display text-xl font-extrabold text-mist-50">{s.title}</h3>
                <p className="text-sm leading-relaxed text-mist-300">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <HomePricingSection />

      {/* Footer CTA */}
      <section className="border-t border-ink-700 px-6 py-20 text-center">
        <h2 className="mb-4 text-balance font-display text-4xl font-extrabold text-mist-50 md:text-5xl">Өнөөдөр эхэл</h2>
        <p className="mx-auto mb-8 max-w-xl text-pretty text-mist-300">
          Өдөр бүр 10 минутыг зарцуулж чадвал сарын дараа та өөртөө ч итгэхгүй үр дүн гарна шүү.
        </p>
        <Link href="/register" className="btn-chunky px-10 py-4 text-lg">
          Яг одоо эхэл <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </section>
    </>
  );
}
