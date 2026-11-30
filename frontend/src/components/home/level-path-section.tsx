import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HOME_LEVELS } from "@/components/home/grammar-levels";

/** A1 → C1 түвшний зам: түвшин бүрийн чадвар, дүрмийн тоо, эхний сэдвүүд */
export function LevelPathSection() {
  return (
    <section id="levels" className="border-t border-ink-700 bg-ink-900 px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-brand">Түвшний зам</p>
        <h2 className="mb-4 text-balance font-display text-3xl font-extrabold text-mist-50 md:text-4xl">A1-ээс C1 хүртэл алхам алхмаар</h2>
        <p className="mb-12 max-w-2xl text-pretty text-mist-300">
          Олон улсын CEFR жишгээр 5 түвшинд хуваасан. Түвшин бүр өмнөхийнхөө дээр суурилна. Хаанаас эхлэхээ мэдэхгүй бол түвшин тогтоох
          тест өгөөрэй.
        </p>

        <ol className="relative grid gap-4 lg:grid-cols-5">
          {/* Түвшнүүдийг холбосон шугам (desktop) */}
          <span className="absolute left-6 right-6 top-6 hidden h-px bg-gradient-to-r from-brand/60 via-brand/30 to-ink-600 lg:block" aria-hidden />
          {HOME_LEVELS.map((l, i) => (
            <li key={l.code} className="relative flex gap-4 lg:flex-col">
              {/* mobile: босоо шугам */}
              {i < HOME_LEVELS.length - 1 && <span className="absolute bottom-[-1rem] left-6 top-12 w-px bg-ink-600 lg:hidden" aria-hidden />}
              <span className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-b-4 border-brand/60 bg-ink-950 font-display text-base font-extrabold text-brand">
                {l.code}
              </span>
              <div className="min-w-0 flex-1 card-chunky p-4">
                <h3 className="font-display text-base font-semibold text-mist-50">{l.name}</h3>
                <p className="mt-1 text-sm leading-relaxed text-mist-300">{l.canDo}</p>
                <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={`${l.code} түвшний эхний сэдвүүд`}>
                  {l.topics.map((t) => (
                    <li key={t} className="rounded-md border border-ink-600 px-2 py-0.5 text-xs text-mist-300 [overflow-wrap:anywhere]">
                      {t}
                    </li>
                  ))}
                </ul>
                <Link href={l.href} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand hover:text-brand-hover">
                  {l.code} — {l.ruleCount} дүрэм <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Link
            href="/placement-test"
            className="btn-chunky"
          >
            Түвшингээ тогтоох <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <p className="text-sm text-mist-400">Тест дуусахад аль түвшнээс эхлэх нь тодорхой болно.</p>
        </div>
      </div>
    </section>
  );
}
