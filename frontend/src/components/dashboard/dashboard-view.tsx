// frontend/src/components/dashboard/dashboard-view.tsx
// Хэрэглэгчийн самбар — шинэ хэрэглэгчид «хаанаас эхлэх», ColorEnglish-д юу байгааг бүгдийг нь нэг дор харуулна.
'use client';

import { LevelReport } from './level-report';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, ClipboardCheck, Crown, Flame, GraduationCap, Headphones, Layers, RotateCcw } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { getApiErrorMessage } from '@/lib/api-error';
import { getLearningOverview, type LearningOverview } from '@/lib/learning-overview';
import { formatSelfAssessedLevel } from '@/lib/onboarding-labels';
import { isFreshLearner, nextStep, type DashboardLevel } from '@/components/dashboard/dashboard-data';
import { GettingStarted, LevelPath, PlanInfo, TodayPlan } from '@/components/dashboard/dashboard-sections';
import { FeatureDirectory, HowItWorks, LearningTips } from '@/components/dashboard/dashboard-guide';

function Hero({ overview, name }: { overview: LearningOverview; name: string }) {
  const step = nextStep(overview);
  const passed = overview.grammar.reduce((n, level) => n + level.passed, 0);
  const total = overview.grammar.reduce((n, level) => n + level.total, 0);
  const { streakDays, activeToday } = overview.activity;
  const fresh = isFreshLearner(overview);
  return (
    <section className="border-b border-ink-700 pb-4 sm:pb-6">
      <p className="ce-kicker mb-3 max-sm:hidden">Миний сургалт</p>
      <div className="relative flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0 max-w-xl break-words">
          <h1 className="font-display text-[clamp(1.25rem,5vw,1.5rem)] font-extrabold text-mist-50 sm:text-3xl">
            Сайн байна уу, {name}!
          </h1>
          <p className="mt-2 hidden text-pretty text-mist-300 sm:block">
            {fresh
              ? 'Эхний хичээлээ сонгоод суралцаж эхлээрэй.'
              : activeToday
                ? 'Өнөөдөр аль хэдийн суралцсан байна — гайхалтай! Хүсвэл үргэлжлүүлээрэй.'
                : 'Өнөөдрийн хичээлээ доорх зөвлөмжөөс сонгоорой.'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ink-600 bg-ink-900 px-3 py-1.5 text-mist-200">
              <GraduationCap className="h-3.5 w-3.5 text-brand" aria-hidden />
              Сурах түвшин: {formatSelfAssessedLevel(overview.recommendedLevel)}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 ${
                streakDays > 0 ? 'border-verb/40 bg-verb/10 text-verb' : 'border-ink-600 bg-ink-900 text-mist-300'
              }`}
            >
              <Flame className="h-3.5 w-3.5" aria-hidden />
              {streakDays > 0 ? `${streakDays} өдөр дараалан` : 'Цуврал эхлүүлээрэй'}
            </span>
            {overview.access.isVip && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-modifier/40 bg-modifier/10 px-3 py-1.5 text-modifier">
                <Crown className="h-3.5 w-3.5" aria-hidden />
                {overview.access.staff ? 'Бүх контент нээлттэй' : 'VIP'}
              </span>
            )}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5 xl:items-end">
          <span className="hidden text-xs font-bold uppercase tracking-wider text-mist-400 sm:block">Дараагийн алхам</span>
          <Link href={step.href} className="btn-chunky w-full break-words px-4 text-left sm:w-fit">
            <span className="min-w-0 flex-1 text-pretty leading-snug">{step.label}</span>
            <ArrowRight className="h-5 w-5 shrink-0" aria-hidden />
          </Link>
          <span className="text-xs text-mist-400">{step.detail}</span>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-4 sm:mt-6 rounded-2xl border border-ink-700 bg-ink-900 p-4 sm:grid-cols-3 sm:gap-6 sm:p-5">
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-sm text-mist-400">Дүрмийн хичээл</dt>
          <dd className="mt-1 font-display text-xl font-extrabold tabular-nums">{total ? `${passed} / ${total}` : '—'}</dd>
          <dd className="ce-meter mt-2" aria-hidden><span style={{width: (total ? 100 * passed / total : 0) + '%'}} /></dd>
        </div>
        <div>
          <dt className="text-sm text-mist-400">7 хоногт</dt>
          <dd className="mt-1 font-display text-xl font-extrabold">{overview.activity.activeDaysLast7} өдөр</dd>
          <dd className="mt-2 flex gap-1" aria-hidden>{Array.from({length:7}, (_,i) => <span key={i} className={i < overview.activity.activeDaysLast7 ? 'h-2 flex-1 rounded-full bg-object' : 'h-2 flex-1 rounded-full bg-ink-700'} />)}</dd>
        </div>
        <div>
          <dt className="text-sm text-mist-400">Тоглолт <span className="sr-only sm:not-sr-only">өнөөдөр</span></dt>
          <dd className="mt-1 font-display text-xl font-extrabold">{overview.games.playsToday}</dd>
          <dd><Link className="text-sm font-bold text-subject hover:underline" href="/leaderboard">Байраа харах →</Link></dd>
        </div>
      </dl>
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Самбар ачаалж байна">
      <div className="h-48 animate-pulse rounded-3xl bg-ink-800" />
      <div className="h-64 animate-pulse rounded-3xl bg-ink-800/70" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="h-56 animate-pulse rounded-3xl bg-ink-800/70 xl:col-span-2" />
        <div className="h-56 animate-pulse rounded-3xl bg-ink-800/70" />
      </div>
    </div>
  );
}

export function DashboardView({ levels, totalRules }: { levels: DashboardLevel[]; totalRules: number }) {
  const user = useAuthStore((s) => s.user);
  const [overview, setOverview] = useState<LearningOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    getLearningOverview()
      .then(setOverview)
      .catch((err) => setError(getApiErrorMessage(err, 'Самбарын мэдээлэл татахад алдаа гарлаа')));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <div className="card-chunky mx-auto max-w-md p-8 text-center">
        <p className="text-mist-200">{error}</p>
        <button type="button" onClick={load} className="btn-chunky-ghost mt-5">
          <RotateCcw className="h-4 w-4" aria-hidden /> Дахин оролдох
        </button>
      </div>
    );
  }
  if (!overview) return <DashboardSkeleton />;

  const name = user?.firstName ?? 'суралцагч';

  return (
    <div className="space-y-7 pb-10 sm:space-y-9">
      <Hero overview={overview} name={name} />
      <nav aria-label="Шууд нээх" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {([
          ['/reading','Унших',BookOpen,'text-verb'],
          ['/listening','Сонсох',Headphones,'text-object'],
          ['/reading/words','Миний үгс',Layers,'text-subject'],
          ['/esh','ЭЕШ бэлтгэл',ClipboardCheck,'text-modifier'],
        ] as const).map(([href,label,Icon,tone]) => (
          <Link key={href} href={href} className="flex min-h-14 items-center gap-2 rounded-xl border border-ink-700 px-3 text-sm font-bold hover:border-brand hover:bg-ink-900">
            <Icon className={`h-5 w-5 shrink-0 ${tone}`} aria-hidden/>{label}
          </Link>
        ))}
      </nav>
      <LevelReport overview={overview} />
      <LevelPath overview={overview} levels={levels} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <TodayPlan overview={overview} className="xl:col-span-2" />
        <PlanInfo overview={overview} />
      </div>
      <GettingStarted overview={overview} />
      <FeatureDirectory overview={overview} totalRules={totalRules} />
      <details className="group border-t border-ink-700">
        <summary className="cursor-pointer py-5 font-display text-lg font-extrabold text-subject">Сурах арга ба зөвлөмж</summary>
        <div className="space-y-5"><HowItWorks /><LearningTips overview={overview} /></div>
      </details>
    </div>
  );
}
