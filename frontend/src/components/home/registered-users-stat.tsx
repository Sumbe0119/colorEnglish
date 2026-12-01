"use client";

import { useHomeStats } from "@/components/home/use-home-stats";

/** Hero-ийн тоон үзүүлэлтийн нэг хавтан — нийт бүртгэлтэй хэрэглэгч (татаж чадаагүй бол нуугдана) */
export function RegisteredUsersStat({ className }: { className?: string }) {
  const { stats, failed } = useHomeStats();
  if (failed) return null;
  return (
    <div className={className}>
      <dt className="mt-0.5 text-xs leading-snug text-mist-400">бүртгэлтэй хэрэглэгч</dt>
      <dd className="font-display text-2xl font-extrabold tabular-nums text-mist-50" aria-busy={!stats}>
        {stats ? stats.totalLearners.toLocaleString("mn-MN") : "—"}
      </dd>
    </div>
  );
}
