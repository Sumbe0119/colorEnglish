// frontend/src/components/home/use-home-stats.ts
// GET /public/home-stats — нэвтрэлтгүй (backend games.service publicHomeStats, 60с кэштэй).
// Нэг хуудсанд хэд хэдэн компонент ашиглавал нэг л удаа дуудна.
"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export type HomeStats = {
  /** Идэвхтэй, бүртгэлтэй суралцагчид (STUDENT) */
  totalLearners: number;
  totalPlayers: number;
  topPlayers: { rank: number; name: string; score: number; games: number }[];
};

let pending: Promise<HomeStats> | null = null;

function fetchHomeStats() {
  if (!pending) {
    pending = api.get<HomeStats>("/public/home-stats").then(({ data }) => data);
    // Алдаа гарвал дараагийн удаа дахин оролдоно
    pending.catch(() => {
      pending = null;
    });
  }
  return pending;
}

export function useHomeStats() {
  const [stats, setStats] = useState<HomeStats | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchHomeStats()
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { stats, failed };
}
