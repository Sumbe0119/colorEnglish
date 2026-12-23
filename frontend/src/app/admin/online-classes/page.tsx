// frontend/src/app/admin/online-classes/page.tsx
// Админ: Online ангиуд — жагсаалт, шинэ анги үүсгэх
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarDays, MonitorPlay, Plus, UsersRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { OnlineClassFormDialog } from '@/components/admin/online-class-form-dialog';
import {
  adminListOnlineClasses,
  ENROLL_STATE_LABELS,
  formatDateTime,
  type AdminOnlineClass,
} from '@/lib/online-class-services';
import { formatMnt } from '@/lib/billing-services';
import { getApiErrorMessage } from '@/lib/api-error';
import { toast } from '@/store/toast-store';

export default function AdminOnlineClassesPage() {
  const router = useRouter();
  const [classes, setClasses] = useState<AdminOnlineClass[] | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      setClasses(await adminListOnlineClasses());
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Ангиудыг ачаалж чадсангүй'));
      setClasses([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const closeCreate = useCallback(() => setCreateOpen(false), []);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/admin" className="text-sm text-mist-400 hover:text-mist-50">
            ← Admin
          </Link>
          <h1 className="mt-2 flex items-center gap-2 font-display text-2xl font-semibold">
            <MonitorPlay className="h-6 w-6 text-brand" />
            Online анги
          </h1>
          <p className="mt-1 text-sm text-mist-400">
            Анги нээж төлбөр, элсэлтийн хугацаа, сурагчийн тоог тохируулна. Төлсөн сурагчид ангийн өрөөнд орж таны оруулсан
            мэдээллийг харна.
          </p>
        </div>
        <Button type="button" onClick={() => setCreateOpen(true)} className="shrink-0 py-2.5">
          <Plus className="h-4 w-4" /> Шинэ анги
        </Button>
      </div>

      {!classes ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
        </div>
      ) : classes.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink-600 px-5 py-16 text-center text-sm text-mist-400">
          Анги байхгүй. «Шинэ анги» дарж нэмнэ үү.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c) => (
            <Link
              key={c.id}
              href={`/admin/online-classes/${c.id}`}
              className={`flex flex-col rounded-2xl border p-5 transition-colors hover:border-brand/50 ${
                c.isPublished ? 'border-ink-700 bg-ink-900' : 'border-ink-700/50 bg-ink-950/50'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    c.isPublished ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-200'
                  }`}
                >
                  {c.isPublished ? 'Нийтэлсэн' : 'Ноорог'}
                </span>
                <span className="rounded-full bg-ink-800 px-2.5 py-0.5 text-[11px] text-mist-300">
                  {ENROLL_STATE_LABELS[c.enrollState]}
                </span>
              </div>
              <h2 className="mt-2 font-display text-lg font-semibold text-mist-50">{c.title}</h2>
              <div className="mb-4 mt-3 space-y-1 text-xs text-mist-300">
                <p className="flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-brand" /> Эхлэх: {formatDateTime(c.classStartsAt)}
                </p>
                <p className="flex items-center gap-1.5">
                  <UsersRound className="h-3.5 w-3.5 text-brand" /> {c.enrolledCount}/{c.capacity} төлсөн сурагч
                </p>
              </div>
              <div className="mt-auto flex items-end justify-between gap-2 border-t border-ink-700/80 pt-3">
                <p className="font-display text-xl font-semibold text-brand">{formatMnt(c.priceMnt)}</p>
                <p className="text-xs text-mist-400">Орлого: {formatMnt(c.revenueMnt)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      <OnlineClassFormDialog
        open={createOpen}
        editing={null}
        onClose={closeCreate}
        onSaved={(saved) => {
          setCreateOpen(false);
          router.push(`/admin/online-classes/${saved.id}`);
        }}
      />
    </div>
  );
}
