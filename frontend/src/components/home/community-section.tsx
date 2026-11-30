"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { api } from "@/lib/api";

/** GET /public/home-stats — нэвтрэлтгүй; зөвхөн нэрийн эхний үг + оноо (backend games.service publicHomeStats) */
type HomeStats = {
  totalLearners: number;
  totalPlayers: number;
  topPlayers: { rank: number; name: string; score: number; games: number }[];
};

const MEDALS = ["🥇", "🥈", "🥉"];
const AVATAR_TONES = ["bg-subject/15 text-subject", "bg-verb/15 text-verb", "bg-object/15 text-object", "bg-modifier/15 text-modifier", "bg-brand/15 text-brand"];

const fmt = (n: number) => n.toLocaleString("mn-MN");

/** Нийт суралцагч, тоглогч, leaderboard-ын эхний 5 — минимал */
export function CommunitySection() {
  const [stats, setStats] = useState<HomeStats | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get<HomeStats>("/public/home-stats")
      .then(({ data }) => {
        if (!cancelled) setStats(data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Статистик ирээгүй бол хэсгийг бүхэлд нь нууна (хоосон тоо харуулахгүй)
  if (failed) return null;

  return (
    <section id="community" aria-labelledby="community-title" className="border-t border-ink-700 px-6 py-24">
      <div className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-brand">Хамт олон</p>
          <h2 id="community-title" className="mb-4 text-balance font-display text-3xl font-extrabold text-mist-50 md:text-4xl">
            Та ганцаараа сурахгүй
          </h2>
          <p className="mb-8 max-w-md text-pretty text-mist-300">Бусад суралцагчидтай хамт тоглож, leaderboard дээр байраа ахиулаарай.</p>

          <dl className="grid max-w-md grid-cols-2 gap-3">
            {[
              { label: "нийт суралцагч", value: stats?.totalLearners },
              { label: "тоглоомд оноо авсан", value: stats?.totalPlayers },
            ].map((s) => (
              <div key={s.label} className="card-chunky flex flex-col-reverse px-5 py-4">
                <dt className="mt-1 text-sm text-mist-400">{s.label}</dt>
                <dd className="font-display text-3xl font-extrabold tabular-nums text-mist-50">
                  {s.value === undefined ? (
                    <span className="inline-block h-8 w-20 animate-pulse rounded-lg bg-ink-700" aria-label="Ачаалж байна" role="status" />
                  ) : (
                    fmt(s.value)
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="card-chunky p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-mist-50">
              <Trophy className="h-5 w-5 text-modifier" aria-hidden />
              Шилдэг тоглогчид
            </h3>
            <Link href="/leaderboard" className="inline-flex items-center gap-1 text-sm font-bold text-brand hover:text-brand-hover">
              Бүгдийг үзэх <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>

          {stats === null ? (
            <ul className="space-y-2" aria-hidden>
              {Array.from({ length: 5 }, (_, i) => (
                <li key={i} className="h-12 animate-pulse rounded-2xl bg-ink-900" />
              ))}
            </ul>
          ) : stats.topPlayers.length === 0 ? (
            <div className="rounded-2xl bg-ink-900 p-6 text-center">
              <p className="font-display font-extrabold text-mist-50">Одоохондоо хэн ч оноо аваагүй байна</p>
              <p className="mt-1 text-sm text-mist-400">Эхний тоглогч нь та байж болно.</p>
              <Link href="/sentence-builder" className="btn-chunky mt-4 px-5 py-2 text-sm">
                Тоглоом эхлүүлэх
              </Link>
            </div>
          ) : (
            <ol className="space-y-2">
              {stats.topPlayers.map((p) => (
                <li key={p.rank} className="flex items-center gap-3 rounded-2xl bg-ink-900 px-3 py-2.5">
                  <span className="w-7 text-center font-display text-base font-extrabold tabular-nums text-mist-400">
                    {MEDALS[p.rank - 1] ?? p.rank}
                    <span className="sr-only">-р байр</span>
                  </span>
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-extrabold ${AVATAR_TONES[(p.rank - 1) % AVATAR_TONES.length]}`}
                    aria-hidden
                  >
                    {p.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display font-extrabold text-mist-50">{p.name}</span>
                    <span className="block text-xs text-mist-400">{p.games} тоглоомд оролцсон</span>
                  </span>
                  <span className="font-display text-lg font-extrabold tabular-nums text-mist-50">
                    {fmt(p.score)}
                    <span className="ml-1 text-xs font-bold text-mist-400">оноо</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
