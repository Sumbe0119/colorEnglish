// frontend/src/components/dashboard/dashboard-view.tsx
// Хэрэглэгчийн самбар — шинэ хэрэглэгчид «хаанаас эхлэх», ColorEnglish-д юу байгааг бүгдийг нь нэг дор харуулна.
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Crown, Flame, GraduationCap, RotateCcw } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { getApiErrorMessage } from '@/lib/api-error';
import { getLearningOverview, type LearningOverview } from '@/lib/learning-overview';
import { formatSelfAssessedLevel } from '@/lib/onboarding-labels';
import { isFreshLearner, nextStep, type DashboardLevel } from '@/components/dashboard/dashboard-data';
import { GettingStarted, LevelPath, PlanInfo, TodayPlan } from '@/components/dashboard/dashboard-sections';
import { FeatureDirectory, HowItWorks, LearningTips } from '@/components/dashboard/dashboard-guide';

function Hero({ overview, name }: { overview: LearningOverview; name: string }) {
  const step = nextStep(overview);
  const { streakDays, activeToday } = overview.activity;
  const fresh = isFreshLearner(overview);
  return (
    <section className="card-chunky relative overflow-hidden p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand/10 blur-3xl" aria-hidden />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <h1 className="text-balance font-display text-2xl font-extrabold text-mist-50 sm:text-3xl">
            Сайн байна уу, {name} 👋
          </h1>
          <p className="mt-2 text-pretty text-mist-300">
            {fresh
              ? 'ColorEnglish-д тавтай морил! Доорх алхмуудыг дагаад эхэл — өдөрт 10–15 минут хангалттай.'
              : activeToday
                ? 'Өнөөдөр аль хэдийн суралцсан байна — гайхалтай! Хүсвэл үргэлжлүүлээрэй.'
                : 'Өнөөдрийн дасгалаа хийх цаг боллоо. Өчигдрийн үргэлжлэлээс эхэлье.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ink-600 bg-ink-900 px-3 py-1.5 text-mist-200">
              <GraduationCap className="h-3.5 w-3.5 text-brand" aria-hidden />
              Таны түвшин: {formatSelfAssessedLevel(overview.recommendedLevel)}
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
        <div className="flex flex-col gap-1.5 lg:items-end">
          <span className="text-xs font-bold uppercase tracking-wider text-mist-400">Дараагийн алхам</span>
          <Link href={step.href} className="btn-chunky w-full text-left sm:w-auto">
            <span className="min-w-0 flex-1 text-pretty leading-snug">{step.label}</span>
            <ArrowRight className="h-5 w-5 shrink-0" aria-hidden />
          </Link>
          <span className="text-xs text-mist-400">{step.detail}</span>
        </div>
      </div>
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Самбар ачаалж байна">
      <div className="h-48 animate-pulse rounded-3xl bg-ink-800" />
      <div className="h-64 animate-pulse rounded-3xl bg-ink-800/70" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="h-56 animate-pulse rounded-3xl bg-ink-800/70 lg:col-span-2" />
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

  const fresh = isFreshLearner(overview);
  const name = user?.firstName ?? 'суралцагч';

  return (
    <div className="space-y-8 pb-10">
      <Hero overview={overview} name={name} />
      <GettingStarted overview={overview} />
      {/* Шинэ хэрэглэгчид систем хэрхэн ажилладгийг эрт харуулна */}
      {fresh && <HowItWorks />}
      <div className="grid gap-6 lg:grid-cols-3">
        <TodayPlan overview={overview} className="lg:col-span-2" />
        <PlanInfo overview={overview} />
      </div>
      <LevelPath overview={overview} levels={levels} />
      <FeatureDirectory overview={overview} totalRules={totalRules} />
      {!fresh && <HowItWorks />}
      <LearningTips overview={overview} />
    </div>
  );
}
