// frontend/src/components/dashboard/dashboard-sections.tsx
// Самбарын явцтай холбоотой хэсгүүд: эхлэх алхмууд, өнөөдрийн дасгал, багц, дүрмийн түвшний зам
'use client';

import Link from 'next/link';
import { ArrowRight, BookOpen, Check, CheckCircle2, Circle, Crown, Gamepad2, GraduationCap, Map as MapIcon, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { GRAMMAR_LEVEL_HREF, grammarLevelFor, type LearningOverview } from '@/lib/learning-overview';
import { grammarFocus, startSteps, type DashboardLevel } from '@/components/dashboard/dashboard-data';

export function SectionHeading({ title, desc, icon: Icon }: { title: string; desc?: string; icon?: LucideIcon }) {
  return (
    <div className="mb-4">
      <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-mist-50">
        {Icon && <Icon className="h-5 w-5 text-brand" aria-hidden />}
        {title}
      </h2>
      {desc && <p className="mt-1 text-sm text-mist-400">{desc}</p>}
    </div>
  );
}

/** Шинэ хэрэглэгчийн хийх 5 (+1 сонголттой) алхам — бүгдийг хийсэн бол нуугдана */
export function GettingStarted({ overview }: { overview: LearningOverview }) {
  const steps = startSteps(overview);
  const required = steps.filter((s) => !s.optional);
  const doneCount = required.filter((s) => s.done).length;
  if (doneCount === required.length) return null;
  const firstOpen = steps.find((s) => !s.done)?.id;

  return (
    <section aria-labelledby="start-heading" className="border-b border-ink-700 pb-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="start-heading" className="font-display text-xl font-extrabold text-mist-50">
            Хаанаас эхлэх вэ?
          </h2>
          <p className="mt-1 text-sm text-mist-400">Эдгээр алхмыг дарааллаар нь хийвэл ColorEnglish-ийн бүх хэсэгтэй танилцана.</p>
        </div>
        <div className="w-full sm:w-48">
          <p className="mb-1 text-right text-xs font-bold text-mist-300">
            {doneCount}/{required.length} алхам
          </p>
          <div
            className="h-2 overflow-hidden rounded-full bg-ink-700"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={required.length}
            aria-valuenow={doneCount}
            aria-label="Эхлэх алхмын явц"
          >
            <div className="h-full rounded-full bg-success transition-all" style={{ width: `${(doneCount / required.length) * 100}%` }} />
          </div>
        </div>
      </div>
      <details>
        <summary className="cursor-pointer py-3 text-sm font-bold text-subject">Эхлэх алхмууд · {required.length - doneCount} үлдсэн</summary>
        <ol className="space-y-2">
        {steps.map((s, i) => (
          <li
            key={s.id}
            className={cn(
              'flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center',
              s.id === firstOpen ? 'border-brand/50 bg-brand/5' : 'border-transparent border-b-ink-700',
            )}
          >
            <div className="flex min-w-0 flex-1 items-start gap-3">
              {s.done ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-label="Хийсэн" />
              ) : (
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-ink-500 text-[10px] font-bold text-mist-400">
                  {i + 1}
                </span>
              )}
              <div className="min-w-0">
                <p className={cn('font-bold', s.done ? 'text-mist-400 line-through decoration-mist-500' : 'text-mist-50')}>
                  {s.title}
                  {s.optional && <span className="ml-2 text-xs font-medium text-mist-500 no-underline">(заавал биш)</span>}
                </p>
                {!s.done && <p className="mt-0.5 text-sm text-mist-400">{s.detail}</p>}
              </div>
            </div>
            {!s.done && (
              <Link
                href={s.href}
                className={cn(
                  'shrink-0 self-start rounded-xl px-4 py-2 text-sm sm:self-center',
                  s.id === firstOpen ? 'btn-chunky' : 'btn-chunky-ghost',
                )}
              >
                {s.cta}
              </Link>
            )}
          </li>
        ))}
      </ol>
      </details>
    </section>
  );
}

const GAME_BY_STYLE: Record<string, { href: string; label: string }> = {
  VISUAL: { href: '/draw-guess', label: 'Зураг таах' },
  AUDITORY: { href: '/listening', label: 'Сонсох' },
  READING_WRITING: { href: '/type-rush', label: 'Бичих уралдаан' },
  KINESTHETIC: { href: '/tug-of-war', label: 'Олс татах' },
};

/** Өдрийн зорилгыг дүрэм / өгүүллэг / тоглоом гэж 3 хуваасан богино төлөвлөгөө */
export function TodayPlan({ overview, className }: { overview: LearningOverview; className?: string }) {
  const goal = overview.profile?.dailyGoalMinutes ?? 15;
  const part = Math.max(5, Math.round(goal / 3));
  const g = grammarFocus(overview);
  const story = overview.reading.lastStory;
  const style = overview.profile?.dominantLearningStyle;
  const game = (style && GAME_BY_STYLE[style]) || { href: '/sentence-builder', label: 'Өгүүлбэр бүтээх' };
  const { isVip, freeDailyPlays } = overview.access;

  const tasks = [
    {
      icon: GraduationCap,
      tone: 'text-subject bg-subject/15',
      title: `Дүрэм: ${g.code} түвшин`,
      detail: g.viewed === 0 ? 'Эхний хичээлээ уншаад богино шалгалт өг' : 'Дараагийн хичээлээ үзээд шалгалтад 75%+ ав',
      href: g.href,
    },
    {
      icon: BookOpen,
      tone: 'text-verb bg-verb/15',
      title: story ? `Өгүүллэг: «${story.title}»` : 'Өгүүллэг: шинээр сонгох',
      detail: story ? 'Үргэлжлүүлэн уншаад шинэ үгээ хадгал' : `${overview.reading.totalStories} өгүүллэгээс түвшиндээ тохирохыг сонго`,
      href: story ? `/reading/${story.id}` : '/reading',
    },
    {
      icon: Gamepad2,
      tone: 'text-object bg-object/15',
      title: `Тоглоом: ${game.label}`,
      detail: isVip ? 'Хязгааргүй тоглоно' : `Тоглоом бүрт өдөрт ${freeDailyPlays} удаа үнэгүй`,
      href: game.href,
    },
  ];

  return (
    <section aria-labelledby="today-heading" className={cn('min-w-0 rounded-2xl border border-ink-700 bg-ink-900 p-3 sm:p-6', className)}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id="today-heading" className="font-display text-xl font-extrabold text-mist-50">
          Өнөөдрийн {goal} минут
        </h2>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold',
            overview.activity.activeToday ? 'bg-success/15 text-success' : 'bg-ink-700 text-mist-300',
          )}
        >
          {overview.activity.activeToday ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Circle className="h-3 w-3" aria-hidden />}
          {overview.activity.activeToday ? 'Өнөөдөр суралцсан' : 'Өнөөдөр эхлээгүй'}
        </span>
      </div>
      <ul className="space-y-2">
        {tasks.map((t) => (
          <li key={t.title}>
            <Link
              href={t.href}
              className="group flex min-w-0 items-center gap-2 rounded-xl border border-ink-700 bg-ink-800 p-2.5 sm:gap-4 sm:p-3.5 transition-colors hover:border-brand/40 hover:bg-ink-900"
            >
              <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', t.tone)}>
                <t.icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-words font-bold text-mist-50">{t.title}</span>
                <span className="block text-sm text-mist-400">{t.detail}</span>
              </span>
              <span className="hidden shrink-0 text-xs font-bold text-mist-400 sm:inline">≈{part} мин</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-mist-500 transition-colors group-hover:text-brand" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-mist-500">
        Сүүлийн 7 хоногт {overview.activity.activeDaysLast7} өдөр суралцсан.
      </p>
    </section>
  );
}

/** Үнэгүй багцад юу багтах, VIP юу нэмэх */
export function PlanInfo({ overview }: { overview: LearningOverview }) {
  const { isVip, staff, freeGrammarRules, freeDailyPlays } = overview.access;
  if (isVip) {
    return (
      <section aria-labelledby="plan-heading" className="card-chunky border-modifier/40 p-5 sm:p-6">
        <h2 id="plan-heading" className="flex items-center gap-2 font-display text-lg font-extrabold text-mist-50">
          <Crown className="h-5 w-5 text-modifier" aria-hidden />
          {staff ? 'Бүх контент нээлттэй' : 'VIP идэвхтэй'}
        </h2>
        <ul className="mt-3 space-y-2 text-sm text-mist-300">
          {['A1–C1 бүх дүрмийн хичээл', 'Бүх өгүүллэгийн бүх бүлэг', 'Тоглоомууд хязгааргүй'].map((t) => (
            <li key={t} className="flex gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden /> {t}
            </li>
          ))}
        </ul>
        {!staff && (
          <Link href="/billing" className="mt-4 inline-flex text-sm font-bold text-brand hover:underline">
            Хугацаа, төлбөрийн түүх →
          </Link>
        )}
      </section>
    );
  }
  return (
    <section aria-labelledby="plan-heading" className="card-chunky p-5 sm:p-6">
      <h2 id="plan-heading" className="font-display text-lg font-extrabold text-mist-50">
        Таны багц: Үнэгүй
      </h2>
      <ul className="mt-3 space-y-2 text-sm text-mist-300">
        {[
          `Түвшин бүрийн эхний ${freeGrammarRules} дүрмийн хичээл`,
          'Өгүүллэгүүдийн үнэгүй бүлгүүд',
          `Тоглоом бүрт өдөрт ${freeDailyPlays} удаа (шөнө 00:00-д сэргэнэ)`,
          'Түвшин тогтоох, суралцах арга барил, зан чанарын тест',
        ].map((t) => (
          <li key={t} className="flex gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden /> {t}
          </li>
        ))}
      </ul>
      <div className="mt-4 rounded-2xl border-2 border-modifier/40 bg-modifier/10 p-3.5">
        <p className="flex items-center gap-2 text-sm font-extrabold text-mist-50">
          <Crown className="h-4 w-4 text-modifier" aria-hidden /> VIP-ээр бүгд нээгдэнэ
        </p>
        <p className="mt-1 text-xs text-mist-300">Бүх дүрэм, өгүүллэгийн бүх бүлэг, хязгааргүй тоглоом.</p>
        <Link href="/billing" className="btn-chunky mt-3 w-full rounded-xl px-4 py-2 text-sm">
          VIP авах
        </Link>
      </div>
    </section>
  );
}

/** A1 → C1 дүрмийн зам, түвшин бүрийн явц */
export function LevelPath({ overview, levels }: { overview: LearningOverview; levels: DashboardLevel[] }) {
  const recommended = grammarLevelFor(overview.recommendedLevel);
  return (
    <section aria-labelledby="path-heading">
      <div className="mb-4">
        <h2 id="path-heading" className="flex items-center gap-2 font-display text-xl font-extrabold text-mist-50">
          <MapIcon className="h-5 w-5 text-brand" aria-hidden />
          Таны сурах зам: A1 → C1
        </h2>
        <p className="mt-1 text-sm text-mist-400">
          Дүрмийн хичээл 5 түвшинтэй. Хичээл бүрийн шалгалтад 75%-иас дээш авбал тэнцэж, дараагийнх нь нээгдэнэ.
        </p>
      </div>
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {levels.map((l) => {
          const slug = l.code.toLowerCase() as keyof typeof GRAMMAR_LEVEL_HREF;
          const g = overview.grammar.find((x) => x.level === slug);
          const passed = g?.passed ?? 0;
          const total = g?.total ?? l.ruleCount;
          const isRec = slug === recommended;
          const pct = total ? Math.round((passed / total) * 100) : 0;
          return (
            <li key={l.code}>
              <Link
                href={l.href}
                className={cn(
                  'flex h-full flex-col rounded-2xl border p-4 transition-colors hover:border-brand hover:bg-ink-900',
                  isRec ? 'border-brand/60 bg-brand/5' : 'border-ink-700 bg-ink-800',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-2xl font-extrabold text-mist-50">{l.code}</span>
                  {isRec && <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-extrabold text-ink-950">Танд</span>}
                  {!isRec && pct === 100 && <CheckCircle2 className="h-5 w-5 text-success" aria-label="Дууссан" />}
                </div>
                <p className="mt-0.5 text-sm font-bold text-mist-200">{l.name}</p>
                <p className="mt-2 hidden flex-1 text-xs text-mist-400 sm:line-clamp-2">{l.topics.join(', ')}…</p>
                <div className="mt-3">
                  <div className="h-1.5 overflow-hidden rounded-full bg-ink-700" aria-hidden>
                    <div className="h-full rounded-full bg-success" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1 text-xs font-bold text-mist-400">
                    {passed}/{total} хичээл · {pct}%
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
