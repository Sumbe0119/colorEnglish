// frontend/src/components/dashboard/dashboard-guide.tsx
// Самбарын танилцуулах хэсгүүд: систем хэрхэн ажилладаг, бүх боломжийн жагсаалт, зөвлөмж
'use client';

import Link from 'next/link';
import {
  BookOpen,
  Car,
  ChevronDown,
  ClipboardCheck,
  Compass,
  Crown,
  MonitorPlay,
  Ear,
  Eye,
  Gamepad2,
  GraduationCap,
  Headphones,
  Layers,
  Library,
  Lightbulb,
  Palette,
  Puzzle,
  Repeat,
  Sparkles,
  Swords,
  Trophy,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PART_HINT, PART_LABEL } from '@/lib/grammar/markup';
import type { SentencePart } from '@/lib/grammar/types';
import { PART_CHIP_CLASS } from '@/components/rule/colored-sentence';
import { LEARNING_STYLE_LABELS } from '@/lib/learning-style';
import { MBTI_TYPES } from '@/lib/mbti';
import { formatSelfAssessedLevel } from '@/lib/onboarding-labels';
import type { GameKind, LearningOverview } from '@/lib/learning-overview';
import { SectionHeading } from '@/components/dashboard/dashboard-sections';

const EXAMPLE: { text: string; part: SentencePart }[] = [
  { text: 'She', part: 'subject' },
  { text: 'has been studying', part: 'verb' },
  { text: 'English', part: 'object' },
  { text: 'for three years', part: 'modifier' },
];

const FLOW: { icon: LucideIcon; title: string; en: string; body: string }[] = [
  { icon: Eye, title: 'Унших', en: 'Read', body: 'Сонирхолтой өгүүллэг, дүрмийн жишээ өгүүлбэрийг уншина.' },
  { icon: Layers, title: 'Ойлгох', en: 'Understand', body: 'Өгүүлбэрийн гишүүд өнгөөр ялгагдана. Үг дээр дарвал монгол орчуулга гарна.' },
  { icon: Ear, title: 'Сонсох', en: 'Listen', body: 'Үг, өгүүлбэр бүрийн англи дуудлагыг сонсож чихээ дасгана.' },
  { icon: Repeat, title: 'Бататгах', en: 'Practice', body: 'Шалгалт, тоглоомоор давтаж, хадгалсан үгээ цээжилнэ.' },
];

/** ColorEnglish-ийн арга — өнгөний тайлбар + 4 алхамт урсгал */
export function HowItWorks() {
  return (
    <section aria-label="Сурах арга">
      <SectionHeading title="ColorEnglish хэрхэн ажилладаг вэ?" desc="Өгүүлбэрийг цээжлэх биш, бүтцийг нь өнгөөр нь харж ойлгоно." icon={Lightbulb} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <div className="card-chunky p-5 xl:col-span-2">
          <p className="text-xs font-bold uppercase tracking-wider text-mist-400">Өнгөний утга</p>
          <p className="mt-3 flex flex-wrap gap-2" lang="en">
            {EXAMPLE.map((w) => (
              <span key={w.text} className={cn('rounded-xl border-2 px-2.5 py-1 font-display text-lg font-extrabold', PART_CHIP_CLASS[w.part])}>
                {w.text}
              </span>
            ))}
          </p>
          <p className="mt-2 text-sm text-mist-400">Тэр гурван жилийн турш Англи хэл сурч байна.</p>
          <dl className="mt-4 space-y-2">
            {EXAMPLE.map((w) => (
              <div key={w.part} className="flex gap-3 text-sm">
                <dt className={cn('w-24 shrink-0 font-bold sm:w-28', PART_CHIP_CLASS[w.part].split(' ').find((c) => c.startsWith('text-')))}>
                  {PART_LABEL[w.part]}
                </dt>
                <dd className="min-w-0 break-words text-mist-300">{PART_HINT[w.part]}</dd>
              </div>
            ))}
          </dl>
        </div>
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:col-span-3">
          {FLOW.map((s, i) => (
            <li key={s.title} className="card-chunky p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand/15 text-brand">
                  <s.icon className="h-5 w-5" aria-hidden />
                </span>
                <p className="font-display font-extrabold text-mist-50">
                  {i + 1}. {s.title} <span className="text-xs font-bold text-mist-500">{s.en}</span>
                </p>
              </div>
              <p className="mt-2 text-sm text-mist-300">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

type Feature = { href: string; icon: LucideIcon; title: string; desc: string; stat?: string; tone: string };

function bestOf(o: LearningOverview, game: GameKind) {
  const g = o.games.byGame.find((x) => x.game === game);
  return g && g.plays > 0 ? `Шилдэг: ${g.bestScore} оноо · ${g.plays} удаа` : 'Тоглоогүй';
}

/** ColorEnglish-д байгаа бүх хэсэг — юу хийдэг, таны явц */
export function FeatureDirectory({ overview: o, totalRules }: { overview: LearningOverview; totalRules: number }) {
  const passedRules = o.grammar.reduce((s, g) => s + g.passed, 0);
  const style = o.profile?.dominantLearningStyle;
  const mbti = o.profile?.mbtiType;
  const placement = o.placementTest;

  const groups: { title: string; icon: LucideIcon; items: Feature[] }[] = [
    {
      title: 'Суралцах',
      icon: GraduationCap,
      items: [
        {
          href: '/rule',
          icon: GraduationCap,
          title: 'Дүрмийн хичээл',
          desc: `A1–C1, нийт ${totalRules} дүрэм. Монгол тайлбар, өнгөт жишээ, дуудлага, шалгалттай.`,
          stat: `${passedRules}/${totalRules} хичээлд тэнцсэн`,
          tone: 'text-subject bg-subject/15',
        },
        {
          href: '/reading',
          icon: BookOpen,
          title: 'Өгүүллэгүүд',
          desc: 'Алдартай өгүүллэгийг бүлэг бүлгээр уншина. Үг дээр дарж орчуулга, дуудлага харна.',
          stat: `${o.reading.started} эхэлсэн · ${o.reading.completed} дууссан · нийт ${o.reading.totalStories}`,
          tone: 'text-verb bg-verb/15',
        },
        {
          href: '/esh',
          title: 'ЭЕШ бэлтгэл',
          icon: ClipboardCheck,
          desc: 'Хугацаатай сорил өгч, алдсан асуултаа монгол тайлбартай давтаарай.',
          tone: 'text-modifier bg-modifier/15',
        },
        {
          href: '/online',
          title: 'Онлайн анги',
          icon: MonitorPlay,
          desc: 'Багштай шууд хичээллэх анги, хуваарийг үзээрэй.',
          tone: 'text-subject bg-subject/15',
        },
        {
          href: '/reading/words',
          icon: Library,
          title: 'Цээжилсэн үгс',
          desc: 'Уншихдаа хадгалсан үгс тань энд цуглана. Тоглоомоор давтаж цээжилнэ.',
          stat: `${o.reading.savedWords} үг`,
          tone: 'text-object bg-object/15',
        },
      ],
    },
    {
      title: 'Тоглоомууд',
      icon: Gamepad2,
      items: [
        {
          href: '/sentence-builder',
          icon: Puzzle,
          title: 'Өгүүлбэр бүтээх',
          desc: 'Холигдсон үгсээс зөв өгүүлбэр угсарч роботоо 10 тавцан давуулна. Эхлэгчдэд хамгийн тохиромжтой.',
          stat: bestOf(o, 'SENTENCE_BUILDER'),
          tone: 'text-brand bg-brand/15',
        },
        {
          href: '/type-rush',
          icon: Car,
          title: 'Бичих уралдаан',
          desc: 'Англи өгүүлбэрийг хурдан, зөв бичих тусам таны машин түрүүлнэ.',
          stat: bestOf(o, 'TYPE_RUSH'),
          tone: 'text-brand bg-brand/15',
        },
        {
          href: '/tug-of-war',
          icon: Swords,
          title: 'Олс татах',
          desc: 'Өгүүлбэрийн хоосон зайг зөв нөхөх бүрт олс таны тал руу. Найзтайгаа эсвэл боттой.',
          stat: bestOf(o, 'TUG_OF_WAR'),
          tone: 'text-brand bg-brand/15',
        },
        {
          href: '/draw-guess',
          icon: Palette,
          title: 'Зураг таах',
          desc: 'Нэг нь англи үгийг зурна, бусад нь таана. Найзуудтайгаа онлайн.',
          stat: bestOf(o, 'DRAW_GUESS'),
          tone: 'text-brand bg-brand/15',
        },
        {
          href: '/listening',
          icon: Headphones,
          title: 'Сонсох',
          desc: 'Бодит ярианы бичлэгээс нэг үг сонгоод хэдэн удаа хэлэгдсэнийг тоолно.',
          stat: o.listening.attempts > 0 ? `${o.listening.correct}/${o.listening.attempts} зөв` : 'Тоглоогүй',
          tone: 'text-brand bg-brand/15',
        },
        {
          href: '/leaderboard',
          icon: Trophy,
          title: 'Leaderboard',
          desc: 'Бүх тоглоомын шилдэг оноогоор бусад суралцагчидтай өрсөлдөнө.',
          tone: 'text-modifier bg-modifier/15',
        },
      ],
    },
    {
      title: 'Өөрийгөө таних',
      icon: Sparkles,
      items: [
        {
          href: '/placement-test',
          icon: ClipboardCheck,
          title: 'Түвшин тогтоох тест',
          desc: '40 асуулт, ~15 минут. A1–C1 түвшин, чадвар бүрийн задаргаа, зөвлөмж.',
          stat: placement ? (placement.paid && placement.level ? `Таны түвшин: ${formatSelfAssessedLevel(placement.level)}` : 'Өгсөн — үр дүн нээгээгүй') : 'Өгөөгүй',
          tone: 'text-subject bg-subject/15',
        },
        {
          href: '/learning-style?next=/dashboard',
          icon: Compass,
          title: 'Суралцах арга барил',
          desc: 'Харааны, сонсголын, унших/бичих, хийж сурах — аль нь танд тохирох вэ.',
          stat: style ? `${LEARNING_STYLE_LABELS[style].emoji} ${LEARNING_STYLE_LABELS[style].label}` : 'Тодорхойлоогүй',
          tone: 'text-object bg-object/15',
        },
        {
          href: '/mbti',
          icon: Sparkles,
          title: 'Зан чанарын тест',
          desc: 'Зан чанарын төрөл, танд тохирох суралцах зөвлөмж.',
          stat: mbti ? `${mbti}${MBTI_TYPES[mbti] ? ` — ${MBTI_TYPES[mbti].name}` : ''}` : 'Өгөөгүй',
          tone: 'text-verb bg-verb/15',
        },
      ],
    },
    {
      title: 'Бүртгэл',
      icon: UserRound,
      items: [
        {
          href: '/profile',
          icon: UserRound,
          title: 'Профайл',
          desc: 'Хувийн мэдээлэл, тестийн үр дүн, нэвтэрсэн төхөөрөмжүүд.',
          tone: 'text-mist-200 bg-ink-700',
        },
        {
          href: '/billing',
          icon: Crown,
          title: 'VIP ба төлбөр',
          desc: 'VIP багц авах, хугацаа сунгах, төлбөрийн түүх.',
          stat: o.access.isVip ? 'VIP идэвхтэй' : 'Үнэгүй хэрэглэгч',
          tone: 'text-modifier bg-modifier/15',
        },
      ],
    },
  ];

  return (
    <section aria-labelledby="features-heading">
      <h2 id="features-heading" className="font-display text-xl font-extrabold text-mist-50">
        Сургалтын хэсгүүд
      </h2>
      <p className="mb-5 mt-1 text-sm text-mist-400">Хэсгээ нээж дасгал, ахицаа хараарай.</p>
      <div className="space-y-2">
        {groups.map((g) => (
          <details key={g.title} className="rounded-2xl border border-ink-700 px-4 open:pb-4">
            <summary className="flex min-h-14 cursor-pointer items-center gap-3 font-display font-extrabold text-mist-100">
              <g.icon className="h-5 w-5 text-subject" aria-hidden /> {g.title}<span className="ml-auto text-sm text-mist-400">{g.items.length}</span><ChevronDown aria-hidden size={17} className="ce-chevron" />
            </summary>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {g.items.map((f) => (
                <li key={f.href}>
                  <Link
                    href={f.href}
                    className="group flex h-full gap-3 rounded-2xl border border-ink-700 bg-ink-900 p-4 transition-colors hover:border-brand/40 hover:bg-ink-900"
                  >
                    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', f.tone)}>
                      <f.icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="font-bold text-mist-50 group-hover:text-brand">{f.title}</span>
                      <span className="mt-0.5 flex-1 text-sm text-mist-400">{f.desc}</span>
                      {f.stat && <span className="mt-2 text-xs font-bold text-mist-300">{f.stat}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </section>
  );
}

const STYLE_TIPS: Record<string, string> = {
  VISUAL: 'Өгүүлбэрийн өнгөнд анхаар — эзэн, үйл үгийг өнгөөр нь таньж сур. «Зураг таах» тоглоом танд тохирно.',
  AUDITORY: 'Үг, өгүүлбэр бүрийн дуудлагыг сонсоод чангаар давт. «Сонсох» тоглоом танд тохирно.',
  READING_WRITING: 'Өгүүллэгээ уншиж, шинэ үгээ хадгалаад тэмдэглэ. «Бичих уралдаан» танд тохирно.',
  KINESTHETIC: 'Уншаад зогсохгүй шууд дасгал хий — «Өгүүлбэр бүтээх», «Олс татах» танд тохирно.',
};

export function LearningTips({ overview }: { overview: LearningOverview }) {
  const style = overview.profile?.dominantLearningStyle;
  const tips = [
    'Өдөр бүр бага багаар — 10–15 минут ч гэсэн тасралтгүй суралцах нь нэг өдөр 2 цаг суухаас үр дүнтэй.',
    'Өгүүллэг уншихдаа мэдэхгүй үгээ хадгал — «Цээжилсэн үгс» хэсэгт цуглаад тоглоомоор давтагдана.',
    'Дүрмийн хичээлийг дарааллаар нь үз: шалгалтад 75%-иас дээш авбал дараагийн хичээл нээгдэнэ.',
  ];
  return (
    <section aria-labelledby="tips-heading" className="card-chunky p-5 sm:p-6">
      <h2 id="tips-heading" className="flex items-center gap-2 font-display text-lg font-extrabold text-mist-50">
        <Lightbulb className="h-5 w-5 text-modifier" aria-hidden /> Үр дүнтэй суралцах зөвлөмж
      </h2>
      {style && (
        <p className="mt-3 rounded-2xl border border-object/30 bg-object/10 p-3 text-sm text-mist-200">
          <span className="font-bold">
            {LEARNING_STYLE_LABELS[style].emoji} Та {LEARNING_STYLE_LABELS[style].label.toLowerCase()}:
          </span>{' '}
          {STYLE_TIPS[style]}
        </p>
      )}
      <ul className="mt-3 space-y-2 text-sm text-mist-300">
        {tips.map((t) => (
          <li key={t} className="flex gap-2">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}
