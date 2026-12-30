'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { fetchOnlineClasses, type OnlineClassListItem } from '@/lib/online-class-services';
import { formatMnt } from '@/lib/billing-services';
import { getApiErrorMessage } from '@/lib/api-error';
import { useAuthStore } from '@/store/auth-store';
import { ClassCover, ClassInfo } from '@/components/online/class-info';

export default function OnlineClassesPage() {
  const { user, isLoading } = useAuthStore();
  const [classes, setClasses] = useState<OnlineClassListItem[] | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (isLoading) return;
    setError('');
    setClasses(null);
    let active = true;
    const timer = setTimeout(() => {
      fetchOnlineClasses().then(items => {
        if (active) setClasses(items);
      }).catch(err => {
        if (active) setError(getApiErrorMessage(err, 'Ангиудыг ачаалж чадсангүй'));
      });
    }, 0);
    return () => { active = false; clearTimeout(timer); };
  }, [isLoading, user?.id, retry]);

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="ce-heading">Онлайн ангиуд</h1>
      <p className="ce-intro">Багштайгаа шууд хичээллэх ангиа сонгоорой. Хуваарийг Улаанбаатарын цагаар харууллаа.</p>
      {error ? (
        <div className="mt-6" role="alert">{error}
          <button className="ml-3 text-brand" onClick={() => setRetry(v => v+1)}>Дахин оролдох</button>
        </div>
      ) : !classes ? (
        <div role="status" className="mt-6 h-56 rounded-2xl bg-brand/10 motion-safe:animate-pulse"><span className="sr-only">Ангиудыг ачаалж байна</span></div>
      ) : !classes.length ? (
        <p className="ce-panel mt-6 p-6">Одоогоор нийтлэгдсэн анги байхгүй байна.</p>
      ) : (
        <ul className="mt-6 space-y-5">
          {classes.map(c => {
            const paid = c.myStatus === 'PAID';
            const pending = c.myStatus === 'PENDING';
            return (
              <li key={c.id}>
                <Link href={`/online/${encodeURIComponent(c.id)}`} className="ce-panel grid min-w-0 items-center gap-5 p-4 transition-colors hover:border-brand focus-visible:outline-brand sm:p-6 lg:grid-cols-[38%_1fr] lg:gap-8">
                  <ClassCover course={c}/>
                  <div className="min-w-0">
                    <ClassInfo course={c} paid={paid} pending={pending}/>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ink-600 pt-4">
                      {!paid && <strong className="text-xl text-mist-50">{formatMnt(c.priceMnt)}</strong>}
                      <span className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white">
                        {paid ? 'Өрөөнд орох' : pending ? 'Төлбөр үргэлжлүүлэх' : 'Анги үзэх'} <ArrowRight size={16}/>
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}