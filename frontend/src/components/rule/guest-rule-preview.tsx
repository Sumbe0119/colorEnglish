// frontend/src/components/rule/guest-rule-preview.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import type { GrammarRule } from '@/lib/grammar/types';

/**
 * Зочинд — хичээлийн нэр л харагдана, түгжээтэй. Хичээлийн доторх агуулга (тайлбар, жишээ, бүтэц, шалгалт)
 * огт харагдахгүй; бүртгүүлбэл нээгдэнэ. Хичээлүүдийн жагсаалтыг RuleNav (guest) түгжээтэйгээр харуулна.
 */
export function GuestRulePreview({ rule, index, total }: { rule: GrammarRule; index: number; total: number }) {
  const pathname = usePathname();
  const next = encodeURIComponent(pathname || '/rule');

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="card-chunky relative overflow-hidden p-6 sm:p-8"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -right-2 -top-6 select-none font-display text-[88px] font-extrabold leading-none text-ink-700/40 sm:text-[160px]"
      >
        {String(rule.id).padStart(2, '0')}
      </span>

      <div className="relative">
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-mist-400">
          Дүрэм {index + 1} / {total}
        </span>
        <h2 className="mt-3 text-balance font-display text-2xl font-extrabold leading-tight text-mist-50 sm:text-3xl">{rule.title}</h2>
        <p className="mt-1.5 text-sm font-bold text-brand">{rule.titleMn}</p>

        <div className="mt-6 flex items-start gap-4 rounded-2xl border-2 border-ink-700 bg-ink-900/70 p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-b-4 border-brand/40 bg-brand/10 text-brand">
            <Lock className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 space-y-1">
            <p className="font-display text-base font-extrabold text-mist-50">Хичээл бүртгүүлсний дараа нээгдэнэ</p>
            <p className="text-sm leading-6 text-mist-300">
              Дүрмийн тайлбар, өнгөт жишээ, монгол хэлтэй харьцуулсан тайлбар, шалгалтыг үзэхийн тулд үнэгүй бүртгүүлээрэй. Эхний
              хичээлүүд үнэгүй.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/register?next=${next}`} className="btn-chunky px-5 py-2.5 text-sm">
            Үнэгүй бүртгүүлэх
          </Link>
          <Link href={`/login?next=${next}`} className="btn-chunky-ghost px-5 py-2.5 text-sm">
            Нэвтрэх
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
