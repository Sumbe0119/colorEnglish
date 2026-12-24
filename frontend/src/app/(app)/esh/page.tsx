// frontend/src/app/(app)/esh/page.tsx
// ЭЕШ бэлтгэл — тайлбартай хувилбаруудын жагсаалт (зочин ч үзнэ).
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Clock3, BookOpenCheck, ListChecks } from 'lucide-react';
import { ESH_EXAMS, countEshQuestions } from '@/lib/esh';

export const metadata: Metadata = {
  title: 'ЭЕШ бэлтгэл — ColorEnglish',
  description: 'Англи хэлний ЭЕШ-ийн хувилбарууд: зөв хариулт, орчуулга, яагаад зөв болохыг монголоор тайлбарласан.',
};

export default function EshIndexPage() {
  return (
    <div className="mx-auto max-w-4xl pb-10 text-mist-50">
      <p className="ce-kicker">Англи хэл</p>
      <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">ЭЕШ бэлтгэл</h1>
      <p className="mt-3 max-w-xl leading-7 text-mist-300">
        A, B, C, D хувилбарын дасгал дээр хариулт бүрийн тайлбарыг шууд үзээрэй. Сорилын үед хугацаа дуусахад дүн, алдсан
        асуултууд гарна.
      </p>
      <ul className="mt-7 space-y-5">
        {ESH_EXAMS.map((exam) => (
          <li key={exam.slug} className="overflow-hidden rounded-[22px] border border-ink-600 bg-ink-900">
            <div className="flex h-1.5" aria-hidden>
              <span className="flex-1 bg-subject" />
              <span className="flex-1 bg-verb" />
              <span className="flex-1 bg-object" />
              <span className="flex-1 bg-modifier" />
            </div>
            <div className="p-4 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-extrabold">
                    {exam.year} · Хувилбар {exam.variant}
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-mist-300">
                    <span className="inline-flex items-center gap-2">
                      <ListChecks size={18} aria-hidden />
                      {countEshQuestions(exam)} асуулт
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Clock3 size={17} aria-hidden />
                      80 минут
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <BookOpenCheck size={17} aria-hidden />
                      Монгол тайлбар
                    </span>
                  </div>
                </div>
                <Link
                  href={'/esh/' + exam.slug}
                  className="btn-chunky w-full sm:w-auto"
                  aria-label={exam.title + ' нээх'}
                >
                  Хувилбар нээх <ArrowRight size={18} aria-hidden />
                </Link>
              </div>
              <ol className="mt-6 divide-y divide-ink-700 border-t border-ink-700">
                {exam.sections.map((section, i) => {
                  const count = section.tasks.reduce((n, t) => n + t.questions.length, 0);
                  return (
                    <li key={section.id} className="flex items-center gap-3 py-3 last:pb-0">
                      <span className="font-mono text-xs text-mist-400">{String(i + 1).padStart(2, '0')}</span>
                      <span className="min-w-0 flex-1 font-bold">{section.labelMn}</span>
                      <span className="text-sm tabular-nums text-mist-300">{count} асуулт</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </li>
        ))}

      </ul>
      <p className="mt-5 max-w-2xl text-sm leading-6 text-mist-400">
        Сорилд нэвтэрч орно. Таны хариулт энэ төхөөрөмжид хадгалагдана. Тайлбар, хариултыг ColorEnglish бэлтгэсэн бөгөөд
        албан ёсны түлхүүр биш.
      </p>
    </div>
  );
}
