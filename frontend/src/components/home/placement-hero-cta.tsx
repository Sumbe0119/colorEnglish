"use client";

import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { formatMnt } from "@/lib/billing-services";
import { usePlacementConfig } from "@/components/home/use-placement-config";

/** Hero-гийн гол CTA — минут, асуултын тоо, үнийг API-аас авна */
export function PlacementHeroCta() {
  const config = usePlacementConfig();

  const facts = ["Нэвтрэх шаардлагагүй"];
  if (config) {
    facts.push(`${config.questionCount} асуулт`, `үр дүн ${formatMnt(config.priceMnt)}`);
  }

  return (
    <div className="flex flex-col items-center gap-3 lg:items-start">
      <div className="flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row lg:justify-start">
        <Link href="/placement-test" className="btn-chunky">
          <ClipboardCheck className="h-5 w-5" aria-hidden />
          {config ? `Түвшингээ ${config.estimatedMinutes} минутад тогтоох` : "Түвшингээ тогтоох"}
        </Link>
        <Link href="/register" className="btn-chunky-ghost">
          Бүртгүүлэх
        </Link>
      </div>
      <p className="text-xs text-mist-400">{facts.join(" · ")}</p>
    </div>
  );
}
