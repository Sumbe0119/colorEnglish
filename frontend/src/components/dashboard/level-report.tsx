'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { grammarLevelFor, GRAMMAR_LEVEL_HREF, type LearningOverview } from '@/lib/learning-overview';
import type { LevelCode } from '@/types/api';

export function LevelReport({ overview }: { overview: LearningOverview }) {
  const { assessment: a, promotion } = overview;
  const [closed, close] = useState(false);
  const [error, fail] = useState(false);
  const focus = a?.focus;
  return (
    <section className="ce-panel p-4 sm:p-6">
      {promotion && !closed && (
        <div role="status" className="mb-5 rounded-xl bg-success/10 p-4">
          <strong className="text-success">Баяр хүргэе! Таны түвшин ахилаа</strong>
          <p>{promotion.body}</p>
          <button
            className="ce-action mt-2"
            onClick={async () => {
              try {
                await api.patch('/notifications/' + promotion.id + '/read');
                close(true);
              } catch {
                fail(true);
              }
            }}
          >
            Ойлголоо
          </button>
          {error && <p>Хадгалж чадсангүй. Дахин оролдоорой.</p>}
        </div>
      )}
      <h2 className="ce-kicker">Чадварын үнэлгээ</h2>
      {a && focus ? (
        <>
          <p className="mt-3 font-display text-xl font-bold">
            {a.achieved ?? 'A1-ээс өмнөх шат'} · {a.correct}/40 зөв
          </p>
          <p className="text-sm text-mist-300">
            {new Date(a.takenAt).toLocaleDateString('mn-MN')}{' '}
            {a.delta !== null && ' · Өмнөх тестээс ' + (a.delta > 0 ? '+' : '') + a.delta + ' зөв хариулт'}
          </p>
          <h3 className="my-4 font-bold">
            {focus.passed ? 'C1 хүртэлх шалгуурыг хангалаа' : focus.level + ' түвшинд хүрэхэд анхаарах чадвар'}
          </h3>
          {focus.skills.map((s) => (
            <div key={s.skill} className="border-t border-ink-700 py-3">
              <div className="flex flex-wrap justify-between gap-2">
                <strong>{s.label}</strong>
                <span>
                  {s.correct}/{s.total} зөв · босго {s.required}
                </span>
              </div>
              <div className="ce-meter my-2">
                <span style={{ width: (100 * s.correct) / s.total + '%' }} />
              </div>
              {s.missing ? (
                <Link
                  className="text-subject underline"
                  href={
                    s.skill === 'GRAMMAR'
                      ? GRAMMAR_LEVEL_HREF[grammarLevelFor(focus.level as LevelCode)]
                      : s.skill === 'READING'
                        ? '/reading'
                        : '/reading/words'
                  }
                >
                  {s.missing} зөв хариулт дутуу ·{' '}
                  {s.skill === 'GRAMMAR' ? 'Дүрэм давтах' : s.skill === 'READING' ? 'Эх унших' : 'Үг давтах'}
                </Link>
              ) : (
                <span className="text-success">Шалгуур хангасан</span>
              )}
            </div>
          ))}
        </>
      ) : (
        <p className="my-3">
          Түвшнийг үнэлэхэд бүрэн тестийн үр дүн хэрэгтэй. Одоогийн сурах түвшин таны профайлаас харагдаж байна.
        </p>
      )}
      <p className="my-3 text-sm leading-6 text-mist-400">
        A1–C1 шат бүрд дүрэм 3/4, үгийн сан 2/3, унших 1/1 байвал сурах түвшин автоматаар ахина. Энэ нь ColorEnglish-ийн
        баримжаа үнэлгээ. Сонсох, ярих, бичих чадварыг энэ тестээр хэмжээгүй.
      </p>
      <Link className="ce-action" href="/placement-test">
        Түвшин тогтоох тест · төлбөртэй дүн
      </Link>
    </section>
  );
}
