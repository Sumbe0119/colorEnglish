// frontend/src/app/(app)/online/[id]/page.tsx
// Online анги — төлөөгүй бол танилцуулга + QPay элсэлт, төлсөн бол ангийн өрөө
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { OnlineEnrollPanel } from '@/components/online/online-enroll-panel';
import { OnlineClassRoom } from '@/components/online/online-class-room';
import {
  fetchOnlineClass,
  type OnlineClassDetail,
} from '@/lib/online-class-services';
import { ClassCover, ClassInfo } from '@/components/online/class-info';
import { getApiErrorMessage } from '@/lib/api-error';
import { useAuthStore } from '@/store/auth-store';

export default function OnlineClassPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === 'string' ? params.id : '';
  const { user, isLoading } = useAuthStore();
  const [detail, setDetail] = useState<OnlineClassDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDetail(null);
    setError(null);
    if (isLoading || !id) return;
    let active = true;
    // A navigation or auth change can invalidate this request before it starts.
    const timer = window.setTimeout(() => {
      fetchOnlineClass(id)
        .then((data) => {
          if (active) setDetail(data);
        })
        .catch((err) => {
          if (active) setError(getApiErrorMessage(err, 'Анги олдсонгүй'));
        });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [id, isLoading, user?.id]);

  useEffect(() => {
    if (!detail || detail.id !== id || isLoading || !user?.id ||
        detail.enrollment?.status !== 'PAID' || detail.vipDays <= 0 ||
        detail.enrollment.vipGrantedAt) return;

    let active = true;
    let timer: number;
    const starts = Date.parse(detail.classStartsAt);
    const schedule = (delay: number) => {
      timer = window.setTimeout(refresh, Math.min(delay, 86_400_000));
    };
    async function refresh() {
      if (!active || document.hidden) return;
      if (starts > Date.now()) return schedule(starts - Date.now() + 500);
      try {
        const next = await fetchOnlineClass(id);
        if (!active) return;
        if (next.enrollment?.vipGrantedAt || next.enrollment?.status !== 'PAID' ||
            next.classStartsAt !== detail?.classStartsAt || next.vipDays <= 0) {
          setDetail(next);
          return;
        }
      } catch {
        // Keep the room accessible during a temporary network failure.
      }
      if (active) schedule(15_000);
    }
    const resume = () => {
      window.clearTimeout(timer);
      if (!document.hidden) schedule(500);
    };
    schedule(Math.max(1000, starts - Date.now() + 500));
    document.addEventListener('visibilitychange', resume);
    return () => {
      active = false;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [detail, id, isLoading, user?.id]);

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
    <div className="mx-auto max-w-5xl space-y-5">
      <BackLink />
      <div className={inRoom ? 'space-y-5' : 'grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]'}>
        <article className="ce-panel min-w-0 space-y-5 p-4 sm:p-6">
          <div className={inRoom ? 'grid items-center gap-5 sm:grid-cols-[32%_1fr]' : 'space-y-5'}>
            <ClassCover course={detail} />
            <ClassInfo course={detail} full paid={inRoom} pending={detail.enrollment?.status === 'PENDING'} />
          </div>
          {detail.description && (
            <p className="whitespace-pre-line break-words border-t border-ink-700 pt-5 text-sm leading-6 text-mist-200">{detail.description}</p>
          )}
        </article>
        {inRoom ? <OnlineClassRoom detail={detail} /> : (
          <OnlineEnrollPanel detail={detail} isLoggedIn={!!user} onChange={(next) => {
            setDetail(next);
            if (next.room) requestAnimationFrame(() => {
              const room = document.getElementById('online-room');
              room?.focus({ preventScroll: true });
              room?.scrollIntoView({ block: 'start' });
            });
          }} />
        )}
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/online" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-mist-300 hover:text-brand">
      <ArrowLeft size={16}/> Бүх анги
    </Link>
  );
}
