import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicPricingGrid } from "@/components/billing/public-pricing-grid";
import { CurriculumSection } from "@/components/home/curriculum-section";
import { LevelPathSection } from "@/components/home/level-path-section";
import { HeroSentenceDemo } from "@/components/home/hero-sentence-demo";
import { GamesSection } from "@/components/home/games-section";
import { GAME_COUNT, TOTAL_GRAMMAR_RULES } from "@/components/home/grammar-levels";
import { DailyPriceHighlight } from "@/components/home/daily-price-highlight";
import { LearningStyleSection } from "@/components/home/learning-style-section";
import { LearningStyleStickyBar } from "@/components/home/learning-style-sticky-bar";
import { PlacementTestSection } from "@/components/home/placement-test-section";
import { PlacementHeroCta } from "@/components/home/placement-hero-cta";
import { HomeMobileNav } from "@/components/home/home-mobile-nav";
import { HomeMegaMenu } from "@/components/home/home-mega-menu";
import { HomeFooter } from "@/components/home/home-footer";
import { ThemeToggle } from "@/components/home/theme-toggle";
import { SantaHat } from "@/components/seasonal/santa-hat";
import { NewYearRibbon } from "@/components/seasonal/new-year-ribbon";
import { CommunitySection } from "@/components/home/community-section";
import { FaqSection, type FaqItem } from "@/components/home/faq-section";

export const metadata: Metadata = {
  title: "ColorEnglish — Англи хэлийг өнгөөр нь ойлго",
};
const FAQ: FaqItem[] = [
  {
    q: "Хэлний түвшин хамаатай юу?",
    a: "A1-B2 түвшний хооронд суралцагчдад зориулагдсан. Өмнө нь Англи хэл сураагүй ч асуудалгүй. C1 болон түүнээс дээш түвшний мундагуудад манайх бол арай л тохиромжгүй.",
  },
  {
    q: "Өөрийн түвшингээ хэрхэн мэдэх вэ?",
    a: "Бүртгүүлэлгүй, нэвтрэлгүй түвшин тогтоох тест өгч болно. Дүрэм, үгийн сан, унших даалгавар A1-ээс C1 хүртэл шатлан хэцүүсдэг. Тестээ дуусгасны дараа үр дүнг (түвшин, чадвар тус бүрийн задаргаа, асуулт бүрийн тайлбар, суралцах зөвлөмж) QPay-ээр төлж нээнэ. Асуултын тоо, хугацаа, үнийг «Түвшин тогтоох тест» хэсгээс харна уу.",
  },
  {
    q: "Өдөрт хэдэн минут зарцуулах вэ?",
    a: "Хэдэн ч минут байсан болно, та дуртай үедээ дуртай цагтаа үзэх боломжтой. Хамгийн багадаа 10 минут байхад л болоод явчихна.",
  },
  {
    q: "Live хичээлүүд ордог уу?",
    a: "Одоогоор тийм боломж байхгүй. Бидний зорилго бол таныг өөрийнхөө цагт, өөрийнхөө хурдаар суралцахад туслах явдал юм.",
  },
  {
    q: "Сургалтын хөтөлбөрт юу багтаж байгаа вэ?",
    a: "Spider-Man, Pirates of the Caribbean, Jumanji, Alice in Wonderland гэх мэт Англи хэлний сонирхолтой өгүүллэг, ном зохиолуудыг уншиж дадлага хийн хэлний бүтцээ ойлгож, сонсох, унших чадвараа хөгжүүлэхийн зэрэгцээ үгийн сангаа хөгжилтэй байдлаар нэмэх тоглоомууд багтсан.",
  },
  {
    q: "Анги дүүргэлт байгаа юу?",
    a: "Online class биш учир анги дүүргэлт гэж байхгүй. Дуртай үедээ бүртгүүлж, дуртай үедээ хичээлээ үзэх боломжтой.",
  },
  {
    q: "Дүрмийн хичээл ордог уу?",
    a: `A1-ээс C1 хүртэлх ${TOTAL_GRAMMAR_RULES} дүрмийг монгол тайлбар, дасгал ажил, шалгалттай нь багтаасан Grammar хичээлүүд орсон.`,
  },
];

const HERO_STATS = [
  { value: "5", label: "түвшин, A1-ээс C1" },
  { value: String(TOTAL_GRAMMAR_RULES), label: "дүрмийн хичээл" },
  { value: String(GAME_COUNT), label: "сургалтын тоглоом" },
  { value: "10 мин", label: "өдөрт хангалттай" },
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
    // Theme (light / dark / system) нь html[data-theme]-ээр бүх апп-д үйлчилнэ — ThemeProvider
    <div className="themeable min-h-screen">
      {/* Шинэ жилийн мэндчилгээ — admin-аас унтраавал гарахгүй */}
      <NewYearRibbon />
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-ink-700 bg-ink-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-2 py-4 sm:gap-6 sm:px-4">
          {/* logo.png-ийн бичиг цагаан тул цайвар theme-д icon + текст */}
          <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Color English — нүүр">
            <span className="relative inline-flex shrink-0">
              <Image src="/logo/mobile-logo.png" alt="" width={36} height={36} className="h-9 w-9 rounded-xl" priority />
              <SantaHat />
            </span>
            <span className="font-display text-lg font-extrabold leading-none text-mist-50">
              Color<span className="text-brand">English</span>
            </span>
          </Link>
          <HomeMegaMenu />
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <ThemeToggle className="hidden xl:inline-flex" />
            <Link href="/login" className="hidden whitespace-nowrap text-sm font-bold text-mist-300 transition-colors hover:text-mist-50 sm:inline">
              Нэвтрэх
            </Link>
            <Link
              href="/register"
              className="btn-chunky whitespace-nowrap rounded-xl px-3 py-2 text-sm sm:px-4"
            >
              Бүртгүүлэх
            </Link>
            <HomeMobileNav />
          </div>
        </div>
      </header>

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
              {HERO_STATS.map((s) => (
                <div key={s.label} className="flex flex-col-reverse rounded-2xl border-2 border-ink-700 bg-ink-900/80 px-3 py-3 text-center">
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

      {/* Тоглоомууд + leaderboard */}
      <GamesSection />

      {/* Нийт суралцагч + leaderboard-ын эхний 5 */}
      <CommunitySection />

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
          <figure className="mt-8 rounded-3xl border-2 border-brand/25 bg-brand/5 p-6">
            <blockquote className="max-w-3xl text-pretty text-mist-200">
              Англи хэлээр тогтмол уншиж, сонсох нь тархи тухайн үг, авиа зүй, өгүүлбэрийн бүтцийг аяндаа таньж, ойлгох чадамжийг таны далд
              ухамсарт суулгадаг.
            </blockquote>
            <figcaption className="mt-3 text-sm text-mist-400">Цээжилсэн сүрдэм үгс биш, тодорхой санаа л амжилт авчирна.</figcaption>
          </figure>
        </div>
      </section>

      {/* A1 → C1 түвшний зам */}
      <LevelPathSection />

      {/* Түвшин тогтоох тест — нэвтрэхгүй өгч, үр дүнг QPay-ээр нээнэ */}
      <PlacementTestSection />

      {/* Суралцах арга барил тодорхойлох + графиктай жишээ */}
      <LearningStyleSection />

      {/* Pricing — admin-ийн идэвхтэй багц (/subscriptions/plans) */}
      <section id="pricing" className="border-t border-ink-700 px-6 py-24">
        <div className="mx-auto max-w-6xl">
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-brand">Үнэ</p>
          <h2 className="mb-4 text-balance font-display text-3xl font-extrabold text-mist-50 md:text-4xl">Аяга сүүтэй цайны мөнгөөр сурах боломж</h2>
          <DailyPriceHighlight />
          {/* Зочин → бүртгүүлсний дараа шууд төлбөр рүү; нэвтэрсэн бол /billing (grid өөрөө шийднэ) */}
          <PublicPricingGrid ctaHref="/register?next=%2Fbilling" ctaLabel="VIP авах" highlightIndex={1} />
        </div>
      </section>

      {/* FAQ */}
      <FaqSection id="faq" items={FAQ} />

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
      {/* Footer — Монголын цэгэн газрын зураг + бүлэг бүрийн холбоос */}
      <HomeFooter />
      <LearningStyleStickyBar />
    </div>
  );
}
