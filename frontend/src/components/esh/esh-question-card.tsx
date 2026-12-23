// frontend/src/components/esh/esh-question-card.tsx
// ЭЕШ-ийн нэг асуулт: хариулт сонгоход зөв/буруу + тайлбар нээгдэнэ; «Хариулт харах»-аар шууд үзэж болно.
'use client';

import { Fragment, type ReactNode } from 'react';
import { AlertTriangle, Check, Eye, Languages, Lightbulb, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { EshQuestion, EshSegment } from '@/lib/esh/types';

type Props = {
  question: EshQuestion;
  picked?: string;
  timed?: boolean;
  revealed: boolean;
  onPick: (key: string) => void;
  onReveal: () => void;
};

/** `___`-г хоосон зай болгож зурна */
function withBlanks(text: string): ReactNode[] {
  return text.split(/(_{3,})/).map((part, i) =>
    /^_{3,}$/.test(part) ? (
      <span key={i} className="mx-0.5 inline-block w-14 translate-y-0.5 border-b-2 border-brand/70 align-baseline" aria-label="хоосон зай" />
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

/** Мөр бүрийг тусад нь; «Name: …» бол нэрийг тодруулна (харилцан яриа) */
function Prompt({ text }: { text: string }) {
  return (
    <div className="space-y-1 text-[15px] leading-7 text-mist-50">
      {text.split('\n').map((line, i) => {
        const m = /^([A-Z][A-Za-z.' ]{0,20}):\s(.*)$/.exec(line);
        return (
          <p key={i}>
            {m ? (
              <>
                <span className="font-bold text-brand">{m[1]}:</span> {withBlanks(m[2])}
              </>
            ) : (
              withBlanks(line)
            )}
          </p>
        );
      })}
    </div>
  );
}

function Segments({ segments }: { segments: EshSegment[] }) {
  return (
    <p className="text-[15px] leading-[2.6rem] text-mist-50">
      {segments.map((seg, i) =>
        typeof seg === 'string' ? (
          <Fragment key={i}>{seg}</Fragment>
        ) : (
          <span key={i} className="relative inline-block">
            <span className="underline decoration-brand decoration-2 underline-offset-4">{seg.text}</span>
            <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-xs font-extrabold text-brand">{seg.mark}</span>
          </span>
        ),
      )}
    </p>
  );
}

const ROW = 40; // хослолын мөр бүрийн өндөр (px) — шугамын төгсгөл мөрийн голд тусна
const LINK_W = 56;

/** Шалгалтын хуудас шиг: нэг хоосон зайг хэд хэдэн үгтэй шугамаар холбоно. Хариулсны дараа зайд зөв үг бичигдэнэ. */
function Collocation({ data, fill }: { data: NonNullable<EshQuestion['collocation']>; fill?: string }) {
  const height = data.items.length * ROW;
  const mid = height / 2;
  const blank = (
    <span
      className={cn(
        'flex h-10 min-w-[6.5rem] shrink-0 items-center justify-center rounded-xl border-2 px-3 font-display text-base font-extrabold',
        fill ? 'border-success bg-success/15 text-success' : 'border-dashed border-brand/70 text-brand',
      )}
    >
      {fill ?? '?'}
    </span>
  );
  const items = (
    <ul className={cn('shrink-0', data.blank === 'right' && 'text-right')}>
      {data.items.map((item) => (
        <li key={item} className="flex items-center whitespace-nowrap text-[15px] text-mist-50" style={{ height: ROW }}>
          <span className={cn('w-full', data.blank === 'right' ? 'text-right' : 'text-left')}>{item}</span>
        </li>
      ))}
    </ul>
  );
  const lines = (
    <svg width={LINK_W} height={height} viewBox={`0 0 ${LINK_W} ${height}`} className="shrink-0 text-mist-400" aria-hidden>
      {data.items.map((item, i) => {
        const y = i * ROW + ROW / 2;
        return data.blank === 'left' ? (
          <line key={item} x1={2} y1={mid} x2={LINK_W - 4} y2={y} stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
        ) : (
          <line key={item} x1={4} y1={y} x2={LINK_W - 2} y2={mid} stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
        );
      })}
    </svg>
  );

  return (
    <div className="flex max-w-full items-center overflow-x-auto" aria-label={`${data.lead ?? ''} ___ : ${data.items.join(', ')}`}>
      {data.blank === 'left' ? (
        <>
          {data.lead && <span className="mr-2 text-[15px] font-bold text-mist-50">{data.lead}</span>}
          {blank}
          {lines}
          {items}
        </>
      ) : (
        <>
          {items}
          {lines}
          {blank}
        </>
      )}
    </div>
  );
}

function ExplainRow({ icon, title, children, tone = 'default' }: { icon?: ReactNode; title: string; children: ReactNode; tone?: 'default' | 'warn' }) {
  return (
    <div>
      <p className={cn('mb-1 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide', tone === 'warn' ? 'text-modifier' : 'text-mist-400')}>
        {icon}
        {title}
      </p>
      <p className="text-sm leading-6 text-mist-200">{children}</p>
    </div>
  );
}

export function EshQuestionCard({ question: q, picked, timed, revealed, onPick, onReveal }: Props) {
  const answered = picked !== undefined;
  const open = !timed && (answered || revealed);
  const correct = picked === q.answer;
  const answerOption = q.options.find((o) => o.key === q.answer);
  const short = q.options.every((o) => o.text.length <= 22);

  return (
    <article id={q.id} className="ce-panel scroll-mt-52 sm:scroll-mt-40 p-4 sm:p-5">
      <header className="mb-3 flex flex-wrap items-center gap-2">
        <span className="flex h-8 min-w-8 items-center justify-center rounded-lg bg-brand/15 px-2 font-display text-sm font-extrabold text-brand">{q.label}</span>
        {q.topic && <span className="rounded-full border border-ink-600 bg-ink-800 px-2.5 py-0.5 text-xs text-mist-300">{q.topic}</span>}
        {answered && !timed && (
          <span className={cn('ml-auto inline-flex items-center gap-1 text-xs font-bold', correct ? 'text-success' : 'text-danger')}>
            {correct ? <Check className="h-4 w-4" aria-hidden /> : <X className="h-4 w-4" aria-hidden />}
            {correct ? 'Зөв' : 'Буруу'}
          </span>
        )}
      </header>

      <div className={cn(q.segments && 'pb-3')}>
        {q.collocation ? (
          <Collocation data={q.collocation} fill={open ? answerOption?.text : undefined} />
        ) : q.segments ? (
          <Segments segments={q.segments} />
        ) : (
          q.prompt && <Prompt text={q.prompt} />
        )}
      </div>

      <ul className={cn('mt-4 grid gap-2', short ? 'grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5' : 'grid-cols-1')}>
        {q.options.map((o) => {
          const isAnswer = o.key === q.answer;
          const isPicked = o.key === picked;
          return (
            <li key={o.key}>
              <button
                type="button"
                onClick={() => onPick(o.key)}
                disabled={open}
                aria-pressed={isPicked}
                className={cn(
                  'flex h-full w-full items-start gap-2.5 rounded-xl border-2 px-3 py-2.5 text-left text-sm transition-colors',
                  !open && isPicked && 'border-brand bg-brand/15',
                  !open && !isPicked && 'border-ink-600 bg-ink-800 text-mist-100 hover:border-brand/60 hover:bg-ink-700',
                  open && isAnswer && 'border-success bg-success/15 text-mist-50',
                  open && isPicked && !isAnswer && 'border-danger bg-danger/15 text-mist-50',
                  open && !isAnswer && !isPicked && 'border-ink-700 bg-ink-900 text-mist-400',
                )}
              >
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-extrabold',
                    open && isAnswer ? 'bg-success text-ink-950' : open && isPicked ? 'bg-danger text-white' : 'bg-ink-700 text-mist-200',
                  )}
                >
                  {o.key}
                </span>
                <span className="min-w-0 break-words pt-0.5 leading-5">{o.text}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {!open && !timed && (
        <button
          type="button"
          onClick={onReveal}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold text-mist-400 transition-colors hover:bg-ink-800 hover:text-mist-100"
        >
          <Eye className="h-4 w-4" aria-hidden /> Хариулт, тайлбар харах
        </button>
      )}

      {open && (
        <div className="mt-4 space-y-3 rounded-xl border border-success/30 bg-success/[0.06] p-4">
          <p className="text-sm font-bold text-success">
            Зөв хариулт: {q.answer}
            {answerOption ? ` — ${answerOption.text}` : ''}
          </p>
          {q.translation && (
            <ExplainRow icon={<Languages className="h-3.5 w-3.5" aria-hidden />} title="Орчуулга">
              {q.translation}
            </ExplainRow>
          )}
          <ExplainRow title="Яагаад зөв вэ">{q.why}</ExplainRow>
          {q.others && <ExplainRow title="Бусад хувилбар">{q.others}</ExplainRow>}
          {q.tip && (
            <ExplainRow icon={<Lightbulb className="h-3.5 w-3.5" aria-hidden />} title="Санаж ав">
              {q.tip}
            </ExplainRow>
          )}
          {q.caution && (
            <ExplainRow icon={<AlertTriangle className="h-3.5 w-3.5" aria-hidden />} title="Анхаар" tone="warn">
              {q.caution}
            </ExplainRow>
          )}
        </div>
      )}
    </article>
  );
}
