"use client";

import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { usePlacementConfig } from "@/components/home/use-placement-config";

/** Hero-гийн гол CTA — түвшин тогтоох тест (минутыг API-аас авна) */
export function PlacementHeroCta() {
  const config = usePlacementConfig();

  return (
    <div className="flex justify-center lg:justify-start">
      <Link href="/placement-test" className="btn-chunky">
        <ClipboardCheck className="h-5 w-5" aria-hidden />
        {config ? `Түвшингээ ${config.estimatedMinutes} минутад тогтоох` : "Түвшингээ тогтоох"}
      </Link>
    </div>
  );
}
