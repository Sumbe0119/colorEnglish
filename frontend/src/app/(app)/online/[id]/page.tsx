// frontend/src/app/(app)/online/[id]/page.tsx
// Online анги — төлөөгүй бол танилцуулга + QPay элсэлт, төлсөн бол ангийн өрөө
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CalendarClock, CalendarDays, Clock, Loader2, MonitorPlay, UserRound, UsersRound } from 'lucide-react';
import { OnlineEnrollPanel } from '@/components/online/online-enroll-panel';
import { OnlineClassRoom } from '@/components/online/online-class-room';
import {
  ENROLL_STATE_LABELS,
  fetchOnlineClass,
  formatDateTime,
  type OnlineClassDetail,
} from '@/lib/online-class-services';
import { formatMnt } from '@/lib/billing-services';
import { getApiErrorMessage } from '@/lib/api-error';
import { useAuthStore } from '@/store/auth-store';

export default function OnlineClassPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === 'string' ? params.id : '';
  const { user, isLoading } = useAuthStore();
  const [detail, setDetail] = useState<OnlineClassDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    fetchOnlineClass(id)
      .then((d) => {
        setDetail(d);
        setError(null);
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Анги олдсонгүй')));
  }, [id]);

  useEffect(() => {
    if (isLoading) return;
    load();
  }, [isLoading, user?.id, load]);

  if (error) {
    return (
      <div>
        <BackLink />
        <p className="mt-6 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>
      </div>
    );
  }

  if (!detail) {
    return (
      <p className="mt-8 inline-flex items-center gap-2 text-sm text-mist-400">
        <Loader2 className="h-4 w-4 animate-spin" /> Ачаалж байна…
      </p>
    );
  }

  const inRoom = !!detail.room;

  return (
    <div className="space-y-5">
      <BackLink />

      <div className="ce-panel overflow-hidden">
        {detail.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={detail.coverUrl} alt="" className="max-h-64 w-full object-cover" />
        )}
        <div className="p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand sm:flex">
              <MonitorPlay className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-brand">
                {inRoom ? 'Online анги' : ENROLL_STATE_LABELS[detail.enrollState]}
              </p>
              <h1 className="ce-heading mt-2">{detail.title}</h1>
              <div className="mt-3 grid gap-x-6 gap-y-1.5 text-sm text-mist-300 sm:grid-cols-2">
                {detail.teacherName && (
                  <p className="flex items-center gap-2">
                    <UserRound className="h-4 w-4 text-brand" /> Багш: {detail.teacherName}
                  </p>
                )}
                <p className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-brand" /> Эхлэх: {formatDateTime(detail.classStartsAt)}
                </p>
                {detail.scheduleText && (
                  <p className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-brand" /> {detail.scheduleText}
                  </p>
                )}
                <p className="flex items-center gap-2">
                  <UsersRound className="h-4 w-4 text-brand" /> {detail.enrolledCount}/{detail.capacity} сурагч
                </p>
                {!inRoom && (
                  <p className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-brand" /> Элсэлт: {formatDateTime(detail.enrollStartsAt)} –{' '}
                    {formatDateTime(detail.enrollEndsAt)}
                  </p>
                )}
              </div>
              {!inRoom && <p className="mt-4 font-display text-2xl font-semibold text-brand">{formatMnt(detail.priceMnt)}</p>}
            </div>
          </div>
          {detail.description && (
            <p className="mt-5 whitespace-pre-line border-t border-ink-700 pt-5 text-sm leading-6 text-mist-200">
              {detail.description}
            </p>
          )}
        </div>
      </div>

      {inRoom ? (
        <OnlineClassRoom detail={detail} />
      ) : (
        <OnlineEnrollPanel detail={detail} isLoggedIn={!!user} onChange={setDetail} />
      )}
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/online" className="inline-flex items-center gap-2 text-sm text-mist-400 hover:text-mist-50">
      <ArrowLeft className="h-4 w-4" /> Online ангиуд
    </Link>
  );
}
