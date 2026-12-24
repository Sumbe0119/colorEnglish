// frontend/src/components/esh/esh-exam-view.tsx
// ЭЕШ-ийн нэг хувилбарын тайлбартай материал — хэсэг, даалгавар, асуулт; хариултыг энэ төхөөрөмжид санана.
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { scoreExam } from '@/lib/esh/score';
import Link from 'next/link';
import { ArrowLeft, BookOpenText, Eye, EyeOff, Info, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EshQuestionCard } from '@/components/esh/esh-question-card';
import { EshScrollRail, type RailMark } from '@/components/esh/esh-scroll-rail';
import type { EshExam, EshTask } from '@/lib/esh/types';

import { useAuthStore } from '@/store/auth-store';

type Saved = { deadline?: number; finished?: boolean; picks: Record<string, string>; revealed: Record<string, boolean> };

const EMPTY: Saved = { picks: {}, revealed: {} };

/** Rail-ийн hover-т харуулах асуултын дугаар: нэгдүгээр хэсэгт «17», хоёрдугаарт «2.1 a» (a–f давтагддаг тул) */
function questionRailLabel(task: EshTask, label: string, part: 1 | 2) {
  if (part === 1) return label;
  const head = /^(\d\.\d)/.exec(task.title)?.[1];
  return head ? `${head} ${label}` : label;
}

function storageKey(slug: string) {
  return `ce:esh:${slug}`;
}

function TaskIntro({ task }: { task: EshTask }) {
  return (
    <div className="space-y-3">
      <div>
        <p className="font-display text-base font-extrabold leading-snug text-mist-50 sm:text-lg">{task.title}</p>
        <p className="mt-1 text-sm text-mist-400">
          {task.titleMn} · <span className="font-bold text-brand">{task.points}</span>
        </p>
      </div>

      {task.passage && (
        <div className="card-chunky p-4 sm:p-5">
          <p className="flex items-center gap-2 font-display text-base font-extrabold text-mist-50">
            <BookOpenText className="h-5 w-5 text-brand" aria-hidden />
            {task.passage.title ?? 'Уншлага'}
          </p>
          {task.passage.sourceNote && <p className="mt-1 text-xs text-mist-400">{task.passage.sourceNote}</p>}
          <div className="mt-3 space-y-2 text-sm leading-6 text-mist-200">
            {task.passage.summaryMn.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
      )}

      {task.vocab && (
        <div className="ce-panel-muted p-4">
          <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-mist-400">Түлхүүр үгс</p>
          <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
            {task.vocab.map((v) => (
              <div key={v.en} className="flex gap-2">
                <dt className="font-bold text-mist-50">{v.en}</dt>
                <dd className="text-mist-300">— {v.mn}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {task.wordBank && (
        <div className="flex flex-wrap gap-2">
          {task.wordBank.map((w) => (
            <span key={w.key} className="rounded-lg border border-ink-600 bg-ink-800 px-2.5 py-1 text-sm text-mist-100">
              <span className="font-extrabold text-brand">{w.key}.</span> {w.text}
            </span>
          ))}
        </div>
      )}

      {task.note && (
        <p className="flex gap-2 rounded-xl border border-brand/25 bg-brand/[0.06] px-3 py-2 text-sm leading-6 text-mist-300">
          <Info className="mt-1 h-4 w-4 shrink-0 text-brand" aria-hidden />
          {task.note}
        </p>
      )}
    </div>
  );
}

export function EshExamView({ exam }: { exam: EshExam }) {
  const userId = useAuthStore(s => s.user?.id);
  return <Session key={exam.slug + ':' + userId} exam={exam} scope={exam.slug + ':' + (userId ?? 'guest')} />;
}

function Countdown({ deadline }: { deadline: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  return <strong role="timer">{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')} · </strong>;
}

function Session({ exam, scope }: { exam: EshExam; scope: string }) {
  const [now, setNow] = useState(0);
  const [review, setReview] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [saved, setSaved] = useState<Saved>(EMPTY);
  const [showAll, setShowAll] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Энэ төхөөрөмж дээрх өмнөх хариултууд (хувийн тав тух — алдвал зүгээр)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(scope));
      if (!raw && exam.sourceUrl) {
        const old = localStorage.getItem('ce:paper:' + scope.slice(exam.slug.length + 1) + ':' + exam.slug);
        if (old) {
          const entries = JSON.parse(old);
          const picks: Record<string, string> = {};
          for (const section of exam.sections) for (const task of section.tasks) for (const q of task.questions) {
            const legacy = q.id.replace(/^q/, '').replace(/^p2-(\d)([a-h])$/, '2.$1.$2');
            if (q.options.some(o => o.key === entries[legacy])) picks[q.id] = entries[legacy];
          }
          setSaved({picks, revealed: {}});
        }
      }
      if (raw) {
        const data = JSON.parse(raw);
        if (data?.picks && data.revealed && (!data.deadline || Number.isFinite(data.deadline))) setSaved(data);
      }
      setNow(Date.now());
    } catch {
      setStorageError(true);
    }
  }, [scope, exam]);

  const persist = useCallback(
    (next: Saved) => {
      setSaved(next);
      try {
        localStorage.setItem(storageKey(scope), JSON.stringify(next));
      } catch {
        setStorageError(true);
      }
    },
    [scope],
  );

  const questions = useMemo(() => exam.sections.flatMap((s) => s.tasks.flatMap((t) => t.questions)), [exam]);
  const railMarks = useMemo<RailMark[]>(
    () =>
      exam.sections.flatMap((s) => [
        { id: s.id, kind: 'section' as const, label: s.labelMn },
        ...s.tasks.flatMap((t) => [
          { id: t.id, kind: 'task' as const, label: t.titleMn },
          ...t.questions.map((q) => ({ id: q.id, kind: 'question' as const, label: questionRailLabel(t, q.label, s.part) })),
        ]),
      ]),
    [exam],
  );
  const attempted = questions.filter((q) => saved.picks[q.id] !== undefined);
  const correct = attempted.filter((q) => saved.picks[q.id] === q.answer).length;

  const timed = Boolean(saved.deadline && !saved.finished && saved.deadline > now);
  const done = Boolean(saved.deadline && !timed);

  useEffect(() => {
    if (!timed || !saved.deadline) return;
    const deadline = saved.deadline;
    const timer = window.setTimeout(() => persist({...saved, finished:true}), Math.max(0, deadline - Date.now()));
    return () => clearTimeout(timer);
  }, [timed, saved, persist]);
  const points = scoreExam(exam, saved.picks);
  const reset = () => {
    if (!window.confirm('Одоогийн оролдлогыг цэвэрлэж дасгал эхлэх үү?')) return;
    setReview(false);
    persist(EMPTY);
    setShowAll(false);
  };

  return (
    <div ref={rootRef} className="mx-auto max-w-4xl pr-4 text-mist-50 sm:pr-6 xl:pr-0">
      {!review && <EshScrollRail marks={railMarks} rootRef={rootRef} />}
      <Link href="/esh" className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-mist-400 hover:text-mist-50">
        <ArrowLeft className="h-4 w-4" aria-hidden /> ЭЕШ бэлтгэл
      </Link>

      <header>
        <p className="ce-kicker">{exam.subject}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold leading-tight sm:text-3xl md:text-4xl">{exam.title}</h1>
        <p className="mt-2 text-sm text-mist-300">
          ColorEnglish-ийн сургалтын үнэлгээ · Албан ёсны түлхүүр биш.
          {exam.sourceUrl && <a className="ml-2 underline" href={exam.sourceUrl} target="_blank" rel="noopener noreferrer">БҮТ-ийн эх PDF ↗</a>}
        </p>
        <details className="mt-4 rounded-xl border border-ink-700 bg-ink-900 p-3"><summary className="cursor-pointer text-sm font-bold text-subject">Шалгалтын бүтэц, тайлбар</summary><p className="ce-intro">{exam.summary}</p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {exam.parts.map((p) => (
            <div key={p.part} className="ce-panel-muted px-4 py-3">
              <p className="text-sm font-extrabold text-mist-50">{p.title}</p>
              <p className="mt-1 text-sm leading-6 text-mist-300">{p.note}</p>
            </div>
          ))}
        </div>

        <p className="mt-3 text-xs leading-5 text-mist-500">
          Хариулт, тайлбарыг ColorEnglish бэлтгэсэн. Энэ нь албан ёсны хариултын түлхүүр биш. «Анхаар» гэсэн тэмдэгтэй асуултыг багштайгаа нягтлаарай.
        </p>
        </details>
        {storageError && <p role="alert">Төхөөрөмжид хадгалж чадсангүй.</p>}
        {!timed && <div className="mt-4 flex flex-wrap gap-3">
          <button className="btn-chunky w-full px-4 py-3 sm:w-auto" onClick={() => {
            if ((attempted.length || done) && !window.confirm('Өмнөх оролдлогыг сольж сорил эхлэх үү?')) return;
            const start = Date.now();
            setNow(start);
            setReview(false);
            setShowAll(false);
            persist({ ...EMPTY, deadline: start + 4800000 });
          }}>80 минутын сорил эхлэх</button>
          {done && correct < questions.length && <button className="btn-chunky-ghost px-4 py-3" aria-pressed={review} onClick={() => setReview(!review)}>{review ? 'Бүгдийг харах' : 'Алдсан болон алгассан'}</button>}
        </div>}
      </header>

      {/* Явц + хэсэг рүү үсрэх — гүйлгэхэд дээр наалдана */}
      <div className="sticky -top-4 z-20 -mx-4 mt-5 border-b border-ink-700 bg-ink-950 px-4 py-2 sm:-top-6 sm:-mx-6 sm:px-6 md:-top-10 md:-mx-10 md:px-10">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-4 gap-y-2">
          <div role="progressbar" aria-label="Хариулсан асуулт" aria-valuenow={attempted.length} aria-valuemax={questions.length} className="ce-meter"><span style={{width: (100 * attempted.length / questions.length) + '%'}} /></div>
          <p className="text-sm text-mist-300">
            {timed ? <Countdown deadline={saved.deadline!} /> : <strong>{points} / 100 оноо · {correct} зөв · </strong>} {attempted.length} хариулсан ·{' '}
            <span className="text-mist-400">нийт {questions.length}</span>
          </p>
          {timed ? <button className="btn-chunky ml-auto px-3 py-2" onClick={() => {
            if (window.confirm('Сорилыг дуусгаж дүн харах уу?')) persist({...saved, finished:true});
          }}>Дуусгах</button> : <div className="ml-auto flex items-center gap-1">
            <button
              disabled={done}
              style={done ? {display:"none"} : undefined}
              type="button"
              onClick={() => setShowAll((v) => !v)}
              aria-pressed={showAll}
              aria-label={showAll ? 'Хариултыг нуух' : 'Бүх хариултыг харуулах'}
              className="inline-flex items-center gap-1.5 rounded-lg min-h-11 min-w-11 justify-center px-2.5 py-1.5 text-xs font-bold text-mist-300 hover:bg-ink-800 hover:text-mist-50"
            >
              {showAll ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
              <span className="hidden sm:inline">{showAll ? 'Хариултыг нуух' : 'Бүх хариулт'}</span>
            </button>
            <button
              type="button"
              onClick={reset}
              aria-label="Дахин эхлэх"
              className="inline-flex items-center gap-1.5 rounded-lg min-h-11 min-w-11 justify-center px-2.5 py-1.5 text-xs font-bold text-mist-300 hover:bg-ink-800 hover:text-mist-50"
            >
              <RotateCcw className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Дахин эхлэх</span>
            </button>
          </div>}
          <nav aria-label="Хэсгүүд" className="scrollbar-none -mx-1 flex w-full gap-1.5 overflow-x-auto px-1">
            {exam.sections.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="inline-flex min-h-10 items-center shrink-0 rounded-full border border-ink-600 bg-ink-800 px-3 py-1.5 text-xs font-bold text-mist-200 hover:border-brand/60 hover:text-mist-50"
              >
                {s.labelMn}
              </a>
            ))}
          </nav>
        </div>
      </div>

      <div className="mt-8 space-y-12">
        {exam.sections.map((section) => (
          <section key={section.id} id={section.id} className="scroll-mt-52 sm:scroll-mt-40" aria-labelledby={`${section.id}-title`}>
            <div className="mb-5 border-b border-ink-700 pb-3">
              <p className="text-xs font-extrabold uppercase tracking-wide text-mist-500">
                {section.part === 1 ? 'Нэгдүгээр хэсэг' : 'Хоёрдугаар хэсэг'}
              </p>
              <h2 id={`${section.id}-title`} className="mt-1 font-display text-xl font-extrabold sm:text-2xl">
                {section.label} <span className="text-brand">· {section.labelMn}</span>
              </h2>
            </div>

            <div className="space-y-10">
              {section.tasks.filter(t => !review || t.questions.some(q => saved.picks[q.id] !== q.answer)).map((task) => (
                <div key={task.id} id={task.id} className="scroll-mt-52 sm:scroll-mt-40 space-y-4">
                  <TaskIntro task={task} />
                  <div className="space-y-4">
                    {task.questions.filter(q => !review || saved.picks[q.id] !== q.answer).map((q) => (
                      <EshQuestionCard
                        key={q.id}
                        question={q}
                        timed={timed}
                        picked={saved.picks[q.id]}
                        revealed={done || showAll || Boolean(saved.revealed[q.id])}
                        onPick={(key) => (!saved.deadline || Date.now() < saved.deadline) && persist({ ...saved, picks: { ...saved.picks, [q.id]: key } })}
                        onReveal={() => persist({ ...saved, revealed: { ...saved.revealed, [q.id]: true } })}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {!timed && <div className="card-chunky mt-12 p-5 text-center sm:p-6">
        <p className="font-display text-lg font-extrabold">
          Үр дүн: <span className="text-success">{correct}</span> / {questions.length}
        </p>
        <p className="mt-2 text-sm text-mist-300">Алдсан сэдвээ дүрмийн хичээлээр давтаарай.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Link href="/rule" className="btn-chunky px-5 py-2.5 text-sm">
            Дүрмийн хичээл
          </Link>
          <button type="button" onClick={reset} className="btn-chunky-ghost px-5 py-2.5 text-sm">
            <RotateCcw className="h-4 w-4" aria-hidden /> Дахин эхлэх
          </button>
        </div>
      </div>}
    </div>
  );
}
