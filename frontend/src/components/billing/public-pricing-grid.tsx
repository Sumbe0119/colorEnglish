// frontend/src/components/billing/public-pricing-grid.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { formatMnt, getPricingPlans, type PricingPlan } from "@/lib/billing-services";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/auth-store";

function formatDuration(days: number) {
  if (days % 30 === 0) {
    const months = days / 30;
    return `${months} сар`;
  }
  return `${days} хоног`;
}

export function PublicPricingGrid({
  ctaHref = "/register",
  ctaLabel = "Сонгох",
  highlightIndex = 1,
}: {
  ctaHref?: string;
  ctaLabel?: string;
  /** 0-based; default 2 дахь багцыг онцлох */
  highlightIndex?: number;
}) {
  // Нэвтэрсэн бол шууд төлбөрийн хуудас руу, зочныг бүртгүүлсний дараа тийш нь
  const user = useAuthStore((s) => s.user);
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    (async () => {
      try {
        const data = await getPricingPlans();
        if (!cancelled) setPlans(data);
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (loading) {
    return (
      <div role="status" className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" aria-hidden />
        <span className="sr-only">Багцын мэдээлэл ачаалж байна</span>
      </div>
    );
  }

  if (failed) {
    return (
      <div className="rounded-2xl border border-ink-700 bg-ink-800 p-6 text-center">
        <p className="text-sm text-mist-300">Багцын мэдээлэл түр харагдахгүй байна. Интернэт холболтоо шалгаад дахин оролдоно уу.</p>
        <button
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
          className="mt-4 rounded-xl border border-ink-600 px-4 py-2 text-sm font-medium text-mist-200 transition-colors hover:bg-ink-700"
        >
          Дахин ачаалах
        </button>
      </div>
    );
  }

  if (plans.length === 0) {
    return (
      <div className="rounded-2xl border border-ink-700 bg-ink-800 p-6 text-center">
        <p className="text-sm text-mist-300">Одоогоор нээлттэй багц алга. Удахгүй нэмэгдэнэ.</p>
      </div>
    );
  }

  return (
    <div
      className={`grid gap-6 ${
        plans.length === 1 ? "md:grid-cols-1 max-w-md mx-auto" : plans.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"
      }`}
    >
      {plans.map((plan, index) => {
        const highlight = index === highlightIndex || (plans.length === 1 && index === 0);
        return (
          <div
            key={plan.id}
            className={`flex flex-col justify-between rounded-3xl border-2 border-b-[5px] p-7 ${highlight ? "border-brand bg-brand/5" : "border-ink-700 bg-ink-800"}`}
          >
            <div>
              {highlight && (
                <p className="mb-4 inline-block rounded-full bg-brand/20 px-3 py-1 text-xs font-medium text-brand">Санал болгох</p>
              )}
              <h3 className="mb-1 font-display text-xl font-semibold text-mist-50">{plan.name}</h3>
              {plan.discountPercent > 0 && <p className="text-sm text-mist-400 line-through">{formatMnt(plan.priceMnt)}</p>}
              <p className="mb-1 font-display text-3xl font-semibold text-mist-50">{formatMnt(plan.amountMnt)}</p>
              <p className="mb-1 text-xs text-mist-400">{formatDuration(plan.durationDays)}</p>
              {plan.discountPercent > 0 && <p className="mb-2 text-xs font-medium text-success">−{plan.discountPercent}% хямдрал</p>}
              {plan.description && <p className="mt-3 text-sm leading-relaxed text-mist-300">{plan.description}</p>}
              <ul className="mb-8 mt-4 space-y-2">
                {[
                  "Бүх өгүүллэг нээлттэй",
                  "A1–C1 бүх дүрмийн хичээл",
                  "Тоглоом хязгааргүй (VIP биш: өдөрт 3)",
                  `${plan.durationDays} хоног VIP`,
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-mist-300">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href={user ? "/billing" : ctaHref}
              className={`block rounded-xl px-5 py-3 text-center text-sm font-semibold transition-colors ${
                highlight ? "btn-chunky w-full" : "btn-chunky-ghost w-full"
              }`}
            >
              {ctaLabel}
            </Link>
          </div>
        );
      })}
    </div>
  );
}

/** pricing-section.tsx-д ашиглах товчтой хувилбар */
export function PublicPricingSectionCards() {
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getPricingPlans()
      .then((data) => {
        if (!cancelled) setPlans(data);
      })
      .catch(() => {
        if (!cancelled) setPlans([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mt-10 grid gap-6 md:grid-cols-3">
      {plans.map((plan, index) => {
        const highlighted = index === 1 || plans.length === 1;
        return (
          <div
            key={plan.id}
            className={`rounded-2xl border p-6 ${highlighted ? "border-brand bg-brand-muted/20" : "border-ink-700 bg-ink-950"}`}
          >
            <h3 className="font-display text-lg font-medium text-mist-50">{plan.name}</h3>
            <p className="mt-3">
              <span className="font-display text-3xl font-semibold text-mist-50">{formatMnt(plan.amountMnt)}</span>
              <span className="text-sm text-mist-400"> / {plan.durationDays} хоног</span>
            </p>
            {plan.description && <p className="mt-3 text-sm text-mist-400">{plan.description}</p>}
            <Link href="/register" className="mt-6 block">
              <Button variant={highlighted ? "primary" : "secondary"} className="w-full">
                Сонгох
              </Button>
            </Link>
          </div>
        );
      })}
      {plans.length === 0 && <p className="col-span-full text-center text-sm text-mist-400">Идэвхтэй багц байхгүй.</p>}
    </div>
  );
}
