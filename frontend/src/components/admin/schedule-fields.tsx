// frontend/src/components/admin/schedule-fields.tsx
// Огноо + 24 цагийн сонголт. Талбар бүр нэг товч; дарахад календарь, цагийн самбар формын дотор
// дэлгэгдэнэ (popover биш — scroll-той dialog дотор тасрахгүй, утсан дээр ч багтана).
'use client';

import { KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const pad = (n: number) => String(n).padStart(2, '0');
const WEEKDAYS = ['Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя', 'Ня'];
const HOURS = Array.from({ length: 24 }, (_, i) => pad(i));
const MINUTES = Array.from({ length: 12 }, (_, i) => pad(i * 5));
const ARROWS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** "9:05", "0905", "24:00" → "HH:mm"; буруу бол null */
function parseTime(text: string): string | null {
  const m = /^(\d{1,2}):?(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (min > 59 || h > 24 || (h === 24 && min > 0)) return null;
  return `${pad(h)}:${m[2]}`;
}

export type ScheduleField<K extends string> = {
  key: K;
  label: string;
  /** "YYYY-MM-DDTHH:mm" — 24:00 байж болно, ISO болгохдоо fromLocalInput ашиглана */
  value: string;
  error?: string;
};

type Props<K extends string> = {
  fields: ScheduleField<K>[];
  onChange: (key: K, value: string) => void;
};

export function ScheduleFields<K extends string>({ fields, onChange }: Props<K>) {
  const [active, setActive] = useState<K | null>(null);
  const panelId = useId();
  const triggers = useRef(new Map<K, HTMLButtonElement>());

  const close = () => {
    if (active) triggers.current.get(active)?.focus();
    setActive(null);
  };

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {fields.map((f) => {
        const isOpen = f.key === active;
        const [date, time] = f.value.split('T');
        return (
          // display: contents — утсан дээр самбар товчныхоо доор, desktop дээр гурван товчны доор гарна
          <div key={f.key} className="contents">
            <div className="space-y-1.5">
              <p className="text-sm font-bold text-mist-200" aria-hidden>
                {f.label}
              </p>
              <button
                ref={(el) => {
                  if (el) triggers.current.set(f.key, el);
                  else triggers.current.delete(f.key);
                }}
                type="button"
                onClick={() => setActive(isOpen ? null : f.key)}
                aria-expanded={isOpen}
                aria-controls={isOpen ? panelId : undefined}
                aria-label={`${f.label}: ${date.replaceAll('-', '.')} ${time}${f.error ? `. ${f.error}` : ''}`}
                className={cn(
                  'flex min-h-12 w-full items-center gap-2 rounded-xl border bg-ink-800 px-3 text-left text-base tabular-nums text-mist-50 transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                  isOpen ? 'border-brand bg-brand/10' : f.error ? 'border-danger' : 'border-ink-500 hover:border-brand/50',
                )}
              >
                <CalendarDays className={cn('h-4 w-4 shrink-0', isOpen ? 'text-brand' : 'text-mist-400')} aria-hidden />
                <span className="whitespace-nowrap">{date.replaceAll('-', '.')}</span>
                <span className="ml-auto font-bold">{time}</span>
              </button>
              {f.error && <p className="text-xs text-danger">{f.error}</p>}
            </div>
            {isOpen && (
              <div id={panelId} className="sm:order-last sm:col-span-3">
                <DateTimePanel key={f.key} label={f.label} value={f.value} onChange={(v) => onChange(f.key, v)} onClose={close} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

type PanelProps = { label: string; value: string; onChange: (value: string) => void; onClose: () => void };

function DateTimePanel({ label, value, onChange, onClose }: PanelProps) {
  const [date, time] = value.split('T');
  const [hour, minute] = time.split(':');
  const selected = fromKey(date);
  const [month, setMonth] = useState(() => new Date(selected.getFullYear(), selected.getMonth(), 1));
  const [draft, setDraft] = useState(time);
  const rootRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const focusDay = useRef(false);

  useEffect(() => setDraft(time), [time]);

  useEffect(() => {
    rootRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);

  // Сумаар хөдлөхөд шинэ өдөр рүү focus шилжинэ
  useEffect(() => {
    if (!focusDay.current) return;
    focusDay.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${date}"]`)?.focus();
  }, [date]);

  const pickDate = (d: Date) => {
    setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    onChange(`${toKey(d)}T${time}`);
  };
  const pickTime = (t: string) => onChange(`${date}T${t}`);
  const shiftMonth = (by: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + by, 1));

  const commitDraft = () => {
    const parsed = parseTime(draft);
    if (parsed) pickTime(parsed);
    setDraft(parsed ?? time);
  };

  const onGridKey = (e: KeyboardEvent) => {
    const step = ARROWS[e.key];
    if (!step) return;
    e.preventDefault();
    const from = (e.target as HTMLElement).dataset.day;
    if (!from) return;
    const next = fromKey(from);
    next.setDate(next.getDate() + step);
    focusDay.current = true;
    pickDate(next);
  };

  const onPanelKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    // Зөвхөн самбарыг хаана — dialog-ийн document дээрх Esc сонсогч руу хүргэхгүй
    e.nativeEvent.stopImmediatePropagation();
    onClose();
  };

  // Даваа гарагаас эхэлсэн 6 долоо хоног
  const lead = (month.getDay() + 6) % 7;
  const days = Array.from({ length: 42 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - lead + i));
  const today = toKey(new Date());
  const tabDay = days.some((d) => toKey(d) === date) ? date : toKey(month);

  const chip = (on: boolean) =>
    cn(
      'h-9 rounded-lg text-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
      on ? 'bg-brand font-bold text-ink-950' : 'text-mist-200 hover:bg-ink-700',
    );
  const navClass =
    'grid h-9 w-9 place-items-center rounded-lg text-mist-300 hover:bg-ink-700 hover:text-mist-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={`${label} — огноо, цаг сонгох`}
      onKeyDown={onPanelKey}
      className="rounded-2xl border border-ink-600 bg-ink-800 p-3 sm:p-4"
    >
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-6">
        <div>
          <div className="mb-2 flex h-10 items-center justify-between">
            <button type="button" onClick={() => shiftMonth(-1)} className={navClass} aria-label="Өмнөх сар">
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
            <p className="text-sm font-bold text-mist-50" aria-live="polite">
              {month.getFullYear()} оны {month.getMonth() + 1}-р сар
            </p>
            <button type="button" onClick={() => shiftMonth(1)} className={navClass} aria-label="Дараах сар">
              <ChevronRight className="h-5 w-5" aria-hidden />
            </button>
          </div>
          <div className="grid grid-cols-7 text-center text-xs text-mist-400" aria-hidden>
            {WEEKDAYS.map((w) => (
              <span key={w} className="py-1">
                {w}
              </span>
            ))}
          </div>
          <div ref={gridRef} className="grid grid-cols-7 gap-0.5" onKeyDown={onGridKey}>
            {days.map((d) => {
              const key = toKey(d);
              const on = key === date;
              return (
                <button
                  key={key}
                  type="button"
                  data-day={key}
                  tabIndex={key === tabDay ? 0 : -1}
                  aria-pressed={on}
                  aria-current={key === today ? 'date' : undefined}
                  aria-label={key.replaceAll('-', '.')}
                  onClick={() => pickDate(d)}
                  className={cn(
                    chip(on),
                    !on && d.getMonth() !== month.getMonth() && 'text-mist-500',
                    !on && key === today && 'font-bold text-brand ring-1 ring-inset ring-brand/50',
                  )}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-2 flex h-10 items-center gap-2">
            <label htmlFor="schedule-time" className="text-sm font-bold text-mist-50">
              Цаг
            </label>
            <input
              id="schedule-time"
              value={draft}
              inputMode="numeric"
              maxLength={5}
              autoComplete="off"
              onChange={(e) => setDraft(e.target.value)}
              onFocus={(e) => e.target.select()}
              onBlur={commitDraft}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                commitDraft();
              }}
              className="h-10 w-20 rounded-lg border border-ink-500 bg-ink-900 text-center text-base font-bold tabular-nums text-mist-50 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
            <button
              type="button"
              aria-pressed={hour === '24'}
              onClick={() => pickTime('24:00')}
              className={cn(chip(hour === '24'), 'ml-auto px-3', hour !== '24' && 'border border-ink-500')}
            >
              24:00
            </button>
          </div>
          <div role="group" aria-label="Цаг" className="grid grid-cols-6 gap-0.5">
            {HOURS.map((h) => (
              <button
                key={h}
                type="button"
                aria-pressed={h === hour}
                aria-label={`${h} цаг`}
                onClick={() => pickTime(`${h}:${minute}`)}
                className={chip(h === hour)}
              >
                {h}
              </button>
            ))}
          </div>
          <p className="mb-1 mt-3 text-xs text-mist-400" aria-hidden>
            Минут
          </p>
          <div role="group" aria-label="Минут" className="grid grid-cols-6 gap-0.5">
            {MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={m === minute}
                aria-label={`${m} минут`}
                disabled={hour === '24'}
                onClick={() => pickTime(`${hour}:${m}`)}
                className={cn(chip(m === minute && hour !== '24'), 'disabled:pointer-events-none disabled:opacity-40')}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <Button type="button" className="py-2" onClick={onClose}>
          Болсон
        </Button>
      </div>
    </div>
  );
}
