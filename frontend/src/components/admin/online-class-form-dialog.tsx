// frontend/src/components/admin/online-class-form-dialog.tsx
// Online анги үүсгэх / засах — үнэ, элсэлтийн хугацаа, суудлын тоо, хичээл эхлэх өдөр, VIP хоног
'use client';

import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField, textareaClass } from '@/components/admin/admin-form-fields';
import { OnlineCoverField } from '@/components/admin/online-cover-field';
import { ScheduleFields } from '@/components/admin/schedule-fields';
import { getApiErrorMessage } from '@/lib/api-error';
import { toast } from '@/store/toast-store';
import {
  adminCreateOnlineClass,
  adminUpdateOnlineClass,
  adminUploadOnlineCover,
  fromLocalInput,
  toLocalInput,
  type AdminOnlineClassDetail,
  type OnlineClassInput,
  type OnlineClassSummary,
} from '@/lib/online-class-services';

type Editable = OnlineClassSummary & { meetingUrl: string | null; isPublished: boolean };

type FormState = {
  title: string;
  description: string;
  teacherName: string;
  coverUrl: string;
  scheduleText: string;
  priceMnt: string;
  capacity: string;
  enrollStartsAt: string;
  enrollEndsAt: string;
  classStartsAt: string;
  vipDays: string;
  meetingUrl: string;
  isPublished: boolean;
};

function emptyForm(): FormState {
  const now = new Date();
  const inDays = (d: number, h = 0) => {
    const x = new Date(now);
    x.setDate(x.getDate() + d);
    if (h) x.setHours(h, 0, 0, 0);
    return toLocalInput(x.toISOString());
  };
  return {
    title: '',
    description: '',
    teacherName: '',
    coverUrl: '',
    scheduleText: '',
    priceMnt: '150000',
    capacity: '20',
    enrollStartsAt: toLocalInput(now.toISOString()),
    enrollEndsAt: inDays(14, 23),
    classStartsAt: inDays(15, 19),
    vipDays: '30',
    meetingUrl: '',
    isPublished: false,
  };
}

function toForm(c: Editable): FormState {
  return {
    title: c.title,
    description: c.description ?? '',
    teacherName: c.teacherName ?? '',
    coverUrl: c.coverUrl ?? '',
    scheduleText: c.scheduleText ?? '',
    priceMnt: String(c.priceMnt),
    capacity: String(c.capacity),
    enrollStartsAt: toLocalInput(c.enrollStartsAt),
    enrollEndsAt: toLocalInput(c.enrollEndsAt),
    classStartsAt: toLocalInput(c.classStartsAt),
    vipDays: String(c.vipDays),
    meetingUrl: c.meetingUrl ?? '',
    isPublished: c.isPublished,
  };
}

function toInput(f: FormState): OnlineClassInput {
  const opt = (v: string) => v.trim() || null;
  return {
    title: f.title.trim(),
    description: opt(f.description),
    teacherName: opt(f.teacherName),
    coverUrl: opt(f.coverUrl),
    scheduleText: opt(f.scheduleText),
    priceMnt: Number(f.priceMnt),
    capacity: Number(f.capacity),
    enrollStartsAt: fromLocalInput(f.enrollStartsAt),
    enrollEndsAt: fromLocalInput(f.enrollEndsAt),
    classStartsAt: fromLocalInput(f.classStartsAt),
    vipDays: Number(f.vipDays || 0),
    meetingUrl: opt(f.meetingUrl),
    isPublished: f.isPublished,
  };
}

type Props = {
  open: boolean;
  /** null — шинэ анги */
  editing: Editable | null;
  onClose: () => void;
  onSaved: (saved: AdminOnlineClassDetail) => void;
};

export function OnlineClassFormDialog({ open, editing, onClose, onSaved }: Props) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(editing ? toForm(editing) : emptyForm());
    setCoverFile(null);
  }, [open, editing]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, saving, onClose]);

  if (!open) return null;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const datesInvalid = fromLocalInput(form.enrollEndsAt) <= fromLocalInput(form.enrollStartsAt);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (datesInvalid) {
      toast.error('Элсэлт хаагдах хугацаа эхлэх хугацаанаас хойш байх ёстой');
      return;
    }
    setSaving(true);
    try {
      const input = toInput(form);
      if (coverFile) {
        input.coverUrl = await adminUploadOnlineCover(coverFile);
        // Анги хадгалахад алдаа гарвал дахин оролдоход зургийг давхар upload хийхгүй
        set('coverUrl', input.coverUrl);
        setCoverFile(null);
      }
      const saved = editing ? await adminUpdateOnlineClass(editing.id, input) : await adminCreateOnlineClass(input);
      toast.success(editing ? 'Анги хадгаллаа' : 'Шинэ анги үүслээ');
      onSaved(saved);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Хадгалахад алдаа гарлаа'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-ink-950/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => !saving && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="online-class-form-title"
    >
      <div
        className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-ink-600 bg-ink-900 shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-ink-700 bg-ink-900/95 px-5 py-4 backdrop-blur">
          <h2 id="online-class-form-title" className="font-display text-lg font-semibold text-mist-50">
            {editing ? 'Анги засах' : 'Шинэ online анги'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-1.5 text-mist-400 hover:bg-ink-800 hover:text-mist-50 disabled:opacity-50"
            aria-label="Хаах"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5">
          <Input label="Ангийн нэр" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="IELTS бэлтгэл — 1-р ээлж" required />
          <FormField label="Тайлбар" hint="Сурагчдад танилцуулгад харагдана">
            <textarea className={textareaClass} rows={4} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Багшийн нэр" value={form.teacherName} onChange={(e) => set('teacherName', e.target.value)} />
            <Input
              label="Хуваарь"
              value={form.scheduleText}
              onChange={(e) => set('scheduleText', e.target.value)}
              placeholder="Даваа, Лхагва, Баасан 19:00–20:30"
            />
          </div>
          <OnlineCoverField
            url={form.coverUrl}
            file={coverFile}
            disabled={saving}
            onPick={setCoverFile}
            onRemove={() => {
              setCoverFile(null);
              set('coverUrl', '');
            }}
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Төлбөр (₮)" type="number" min={100} value={form.priceMnt} onChange={(e) => set('priceMnt', e.target.value)} required />
            <Input label="Сурагчийн тоо" type="number" min={1} value={form.capacity} onChange={(e) => set('capacity', e.target.value)} required />
            <Input label="VIP хоног" type="number" min={0} value={form.vipDays} onChange={(e) => set('vipDays', e.target.value)} required />
          </div>

          <ScheduleFields
            fields={[
              { key: 'enrollStartsAt', label: 'Элсэлт эхлэх', value: form.enrollStartsAt },
              {
                key: 'enrollEndsAt',
                label: 'Элсэлт хаагдах',
                value: form.enrollEndsAt,
                error: datesInvalid ? 'Эхлэх хугацаанаас хойш байх ёстой' : undefined,
              },
              { key: 'classStartsAt', label: 'Хичээл эхлэх', value: form.classStartsAt },
            ]}
            onChange={set}
          />
          <p className="-mt-1 text-xs text-mist-400">
            Төлсөн сурагчид «Хичээл эхлэх» өдрөөс эхлэн {Number(form.vipDays || 0)} хоногийн VIP эрх автоматаар нээгдэнэ (0 бол
            VIP олгохгүй).
          </p>

          <Input
            label="Хичээлийн холбоос (Zoom / Meet)"
            value={form.meetingUrl}
            onChange={(e) => set('meetingUrl', e.target.value)}
            placeholder="https://zoom.us/j/…"
          />
          <p className="-mt-2 text-xs text-mist-400">Зөвхөн төлбөр төлсөн сурагчид ангийн өрөөнд харна.</p>

          <label className="flex items-center gap-2 rounded-xl border border-ink-700 bg-ink-950/40 px-4 py-3 text-sm text-mist-300">
            <input type="checkbox" checked={form.isPublished} onChange={(e) => set('isPublished', e.target.checked)} />
            Нийтлэх (сурагчдад харагдана)
          </label>

          <div className="flex gap-3 pt-1">
            <Button type="button" variant="secondary" className="flex-1 py-2.5" onClick={onClose} disabled={saving}>
              Болих
            </Button>
            <Button type="submit" className="flex-1 py-2.5" isLoading={saving}>
              {editing ? 'Хадгалах' : 'Үүсгэх'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
