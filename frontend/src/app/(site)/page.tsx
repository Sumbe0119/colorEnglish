// frontend/src/app/(site)/page.tsx
// Нүүр хуудас — зөвхөн гол мэдээлэл: hero, сургалтын хөтөлбөр, арга барил, үнэ, CTA.
// Тоглоом, түвшний зам, суралцах арга барил, FAQ нь тусдаа хуудсанд (header / footer цэсээр) — app/(site)/*
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FileCheck2 } from "lucide-react";
import { CurriculumSection } from "@/components/home/curriculum-section";
import { HeroSentenceDemo } from "@/components/home/hero-sentence-demo";
import { GAME_COUNT, TOTAL_GRAMMAR_RULES } from "@/components/home/grammar-levels";
import { PlacementHeroCta } from "@/components/home/placement-hero-cta";
import { HomePricingSection } from "@/components/home/home-pricing-section";
import { OnlineClassSpotlight } from "@/components/home/online-class-spotlight";
import { RegisteredUsersStat } from "@/components/home/registered-users-stat";

export const metadata: Metadata = {
  title: "ColorEnglish — Англи хэлийг өнгөөр нь ойлго",
};

const STAT_TILE = "flex flex-col-reverse justify-end px-2 py-1 text-center";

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
      <OnlineClassSpotlight />
      <section className="mx-auto max-w-6xl px-4 pb-10 pt-8 sm:px-6 sm:py-14 lg:pt-20">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.06fr] lg:gap-14">
          <div className="min-w-0 text-center lg:text-left">
            <p className="ce-kicker">Англи хэл · A1–C1</p>
            <h1 className="mx-auto mt-5 max-w-xl text-balance font-display text-[clamp(2rem,5vw,3.75rem)] font-extrabold leading-[1.12] tracking-tight text-mist-50 lg:mx-0">
              Өгүүлбэрийг <span className="text-subject">өнгөөр нь</span> ойлгоё
            </h1>
            <p className="mx-auto mt-5 max-w-md text-pretty text-base leading-7 text-mist-300 sm:text-lg lg:mx-0">
              Өгүүллэг уншиж, үг бүр ямар үүрэгтэйг өнгөөр нь ялгаарай. Үг дээр дарж монгол тайлбарыг уншаад дуудлагыг нь сонсоорой.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <PlacementHeroCta />
              <Link href="/esh" className="ce-action w-full sm:w-auto"><FileCheck2 size={19} aria-hidden />ЭЕШ бэлтгэл</Link>
            </div>
          </div>
          <div className="mx-auto w-full min-w-0 max-w-xl rounded-[24px] border border-ink-600 bg-ink-900 p-4 shadow-card sm:p-7">
            <HeroSentenceDemo bare />
          </div>
        </div>
        <dl className="mt-10 grid grid-cols-2 gap-y-5 border-y border-ink-700 py-6 sm:grid-cols-4 sm:divide-x sm:divide-ink-700 lg:mt-16">
          <RegisteredUsersStat className={STAT_TILE} />
          {HERO_STATS.map((s) => (
            <div key={s.label} className={STAT_TILE}>
              <dt className="mt-0.5 text-xs leading-snug text-mist-400">{s.label}</dt>
              <dd className="font-display text-2xl font-extrabold tabular-nums text-mist-50">{s.value}</dd>
            </div>
          ))}
        </dl>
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
