// frontend/src/app/(app)/online/page.tsx
// Online ангиуд — нийтлэгдсэн ангийн жагсаалт (зочин ч үзнэ)
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, CheckCircle2, Loader2, MonitorPlay, UsersRound } from 'lucide-react';
import {
  ENROLL_STATE_LABELS,
  fetchOnlineClasses,
  formatDate,
  type OnlineClassListItem,
  type OnlineEnrollState,
} from '@/lib/online-class-services';
import { formatMnt } from '@/lib/billing-services';
import { getApiErrorMessage } from '@/lib/api-error';
import { useAuthStore } from '@/store/auth-store';

const STATE_CLASS: Record<OnlineEnrollState, string> = {
  OPEN: 'bg-emerald-500/15 text-emerald-300',
  UPCOMING: 'bg-sky-500/15 text-sky-300',
  FULL: 'bg-amber-500/15 text-amber-200',
  CLOSED: 'bg-ink-700 text-mist-400',
};

export default function OnlineClassesPage() {
  const { user, isLoading } = useAuthStore();
  const [classes, setClasses] = useState<OnlineClassListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isLoading) return;
    fetchOnlineClasses()
      .then(setClasses)
      .catch((err) => setError(getApiErrorMessage(err, 'Ангиудыг ачаалж чадсангүй')));
  }, [isLoading, user?.id]);

  return (
    <div>
      <div className="flex flex-col gap-3 border-b border-ink-700 pb-5 sm:flex-row sm:items-start sm:gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand/15 text-brand">
          <MonitorPlay className="h-6 w-6" />
        </div>
        <div>
          <h1 className="ce-heading">Онлайн анги</h1>
          <p className="ce-intro">Багштайгаа шууд холбогдон суралцаарай. QPay-ээр төлсний дараа ангид нэвтэрч, хичээл эхлэх өдөр VIP эрхээ ашиглана.</p>
        </div>
      </div>

      {error && <p className="mt-6 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>}
      {!classes && !error && (
        <p className="mt-8 inline-flex items-center gap-2 text-sm text-mist-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Ачаалж байна…
        </p>
      )}
      {classes && classes.length === 0 && (
        <p className="mt-6 rounded-xl border border-ink-600/80 bg-ink-900/60 px-4 py-10 text-center text-sm text-mist-400">
          Одоогоор элсэлт авч буй анги алга байна. Удахгүй шинэ анги нээгдэнэ.
        </p>
      )}

      {classes && classes.length > 0 && (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c) => (
            <li key={c.id}>
              <Link
                href={`/online/${c.id}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-ink-600/80 bg-ink-900/70 transition-colors hover:border-brand/50"
              >
                {c.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.coverUrl} alt="" className="aspect-[16/9] w-full object-cover" loading="lazy" />
                ) : (
                  <div className="flex aspect-[16/9] w-full items-center justify-center bg-brand/10">
                    <MonitorPlay className="h-10 w-10 text-brand/70" />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {c.myStatus === 'PAID' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-0.5 text-[11px] font-medium text-success">
                        <CheckCircle2 className="h-3 w-3" /> Элссэн
                      </span>
                    ) : (
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${STATE_CLASS[c.enrollState]}`}>
                        {ENROLL_STATE_LABELS[c.enrollState]}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 font-display text-lg font-semibold text-mist-50 group-hover:text-brand">{c.title}</h2>
                  {c.teacherName && <p className="text-xs text-mist-400">Багш: {c.teacherName}</p>}
                  <div className="mt-3 space-y-1 text-xs text-mist-300">
                    <p className="flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-brand" /> Эхлэх: {formatDate(c.classStartsAt)}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <UsersRound className="h-3.5 w-3.5 text-brand" /> {c.enrolledCount}/{c.capacity} сурагч
                    </p>
                  </div>
                  <p className="mt-auto pt-4 font-display text-xl font-semibold text-brand">{formatMnt(c.priceMnt)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
