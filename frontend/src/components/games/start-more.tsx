// frontend/src/components/games/start-more.tsx
// Тоглоомын эхлэх дэлгэцийг цэвэрхэн байлгах — дүрэм, leaderboard, нэмэлт тохиргоо анхдагчаар хураагдсан.
'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

export function StartMore({
  label = 'Дүрэм ба шилдгүүд',
  openWhen = false,
  className,
  children,
}: {
  label?: React.ReactNode;
  /** true болбол өөрөө нээгдэнэ (жишээ нь доторх талбарт алдаа гарсан үед) */
  openWhen?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(openWhen);
  useEffect(() => {
    if (openWhen) setOpen(true);
  }, [openWhen]);

  return (
    <div className={cn('mt-4', className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="mx-auto flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-mist-400 transition-colors hover:text-mist-50"
      >
        <Info className="h-3.5 w-3.5" aria-hidden />
        {label}
        <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open && <div className="mt-2 space-y-3 rounded-xl border border-ink-600/70 bg-ink-800/40 p-3">{children}</div>}
    </div>
  );
}

/** Дүрмийн богино жагсаалт — хураагдсан хэсэгт */
export function StartRules({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="space-y-1.5 text-left text-xs text-mist-300">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2">
          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" aria-hidden />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
