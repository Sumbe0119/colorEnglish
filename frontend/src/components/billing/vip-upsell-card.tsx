// frontend/src/components/billing/vip-upsell-card.tsx
// AppShell-ийн sidebar дахь VIP урилга — зөвхөн нэвтэрсэн, VIP биш хэрэглэгчид (admin/editor-т биш).
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, Crown } from "lucide-react";
import { getSubscriptionMe } from "@/lib/billing-services";
import { useAuthStore } from "@/store/auth-store";

/** Хуудас солигдох бүрт дахин асуухгүй — хэрэглэгч тус бүрт нэг удаа */
let cache: { userId: string; promise: Promise<boolean> } | null = null;

function needsVip(userId: string) {
  if (cache?.userId !== userId) {
    cache = {
      userId,
      promise: getSubscriptionMe()
        .then((s) => !s.isPro && !s.staffAccess)
        .catch(() => false),
    };
  }
  return cache.promise;
}

export function VipUpsellCard({ onNavigate }: { onNavigate?: () => void }) {
  const userId = useAuthStore((s) => s.user?.id);
  const pathname = usePathname();
  const [show, setShow] = useState(false);

  // Төлбөрийн хуудсанд орсон бол (VIP авч магадгүй) буцаж ирэхэд дахин шалгана
  useEffect(() => {
    if (pathname.startsWith("/billing")) cache = null;
  }, [pathname]);

  useEffect(() => {
    if (!userId) {
      setShow(false);
      return;
    }
    let cancelled = false;
    void needsVip(userId).then((v) => {
      if (!cancelled) setShow(v);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Төлбөрийн хуудсан дээр давхардуулахгүй
  if (!show || pathname.startsWith("/billing")) return null;

  return (
    <div className="mb-3 rounded-2xl border-2 border-b-4 border-modifier/40 bg-modifier/10 p-3">
      <p className="flex items-center gap-2 font-display text-sm font-extrabold text-mist-50">
        <Crown className="h-4 w-4 text-modifier" aria-hidden /> VIP-ээр хязгааргүй
      </p>
      <ul className="mt-2 space-y-1">
        {["Бүх өгүүллэг, дүрмийн хичээл", "Тоглоом өдөрт 3 биш — хязгааргүй"].map((t) => (
          <li key={t} className="flex gap-1.5 text-xs leading-snug text-mist-300">
            <Check className="mt-0.5 h-3 w-3 shrink-0 text-success" aria-hidden />
            {t}
          </li>
        ))}
      </ul>
      <Link href="/billing" onClick={onNavigate} className="btn-chunky mt-3 w-full rounded-xl px-3 py-2 text-sm">
        VIP авах
      </Link>
    </div>
  );
}
