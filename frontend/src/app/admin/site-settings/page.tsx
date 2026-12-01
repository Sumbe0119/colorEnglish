'use client';

import { useEffect, useState } from 'react';
import { Settings, Snowflake } from 'lucide-react';
import { getApiErrorMessage } from '@/lib/api-error';
import { getSeasonalTheme, updateAdminSeasonalTheme, upcomingNewYear } from '@/lib/site-settings';
import { useSeasonalTheme } from '@/components/providers/seasonal-theme-provider';
import { useAuthStore } from '@/store/auth-store';
import { toast } from '@/store/toast-store';
import { cn } from '@/lib/utils';

export default function AdminSiteSettingsPage() {
  const role = useAuthStore((s) => s.user?.role);
  const seasonal = useSeasonalTheme();
  const [newYear, setNewYear] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getSeasonalTheme()
      .then((t) => setNewYear(t.newYear))
      .catch((err) => toast.error(getApiErrorMessage(err, 'Тохиргоо татахад алдаа')));
  }, []);

  if (role !== 'ADMIN') {
    return <p className="text-sm text-mist-400">Энэ хэсэг зөвхөн ADMIN эрхтэй хэрэглэгчид харагдана.</p>;
  }

  const toggle = async () => {
    if (newYear === null) return;
    setSaving(true);
    try {
      const next = await updateAdminSeasonalTheme({ newYear: !newYear });
      setNewYear(next.newYear);
      seasonal.apply(next);
      toast.success(next.newYear ? 'Шинэ жилийн theme идэвхжлээ' : 'Шинэ жилийн theme идэвхгүй боллоо');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Хадгалахад алдаа'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
          <Settings className="h-5 w-5 text-brand" />
          Сайтын тохиргоо
        </h2>
        <p className="mt-1 text-sm text-mist-400">Бүх хэрэглэгчид (зочин ч мөн) нэгэн зэрэг үйлчилнэ.</p>
      </div>

      <section className="ce-panel p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
              <Snowflake className="h-5 w-5" aria-hidden />
            </div>
            <div>
              <h3 className="flex flex-wrap items-center gap-2 font-semibold text-mist-50">
                Шинэ жилийн theme
                {newYear !== null && (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-xs font-medium',
                      newYear ? 'bg-success/15 text-success' : 'bg-ink-700 text-mist-400',
                    )}
                  >
                    {newYear ? 'Идэвхтэй' : 'Идэвхгүй'}
                  </span>
                )}
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-mist-400">
                <li>Бүх хуудсанд цас орно (admin хэсгээс бусад; хөдөлгөөн багасгах тохиргоотой хэрэглэгчид гарахгүй)</li>
                <li>Логон дээр Санта малгай</li>
                <li>Нүүр хуудасны дээд талд «Шинэ {upcomingNewYear()} оны мэнд хүргэе!» тууз, гирлянд</li>
              </ul>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={newYear === true}
            aria-label="Шинэ жилийн theme"
            disabled={newYear === null || saving}
            onClick={toggle}
            className={cn(
              'relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 transition-colors disabled:opacity-50',
              newYear ? 'border-success bg-success' : 'border-ink-600 bg-ink-700',
            )}
          >
            <span
              className={cn(
                'inline-block h-6 w-6 rounded-full bg-white shadow transition-transform',
                newYear ? 'translate-x-6' : 'translate-x-0.5',
              )}
            />
          </button>
        </div>
        <p className="mt-4 text-xs text-mist-500">
          Өөрчлөлт бусад хэрэглэгчдэд хуудсаа дахин ачаалах үед (≈30 секундын дотор) үйлчилнэ.
        </p>
      </section>
    </div>
  );
}
