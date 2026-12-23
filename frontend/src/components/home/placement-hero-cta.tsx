"use client";

import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { usePlacementConfig } from "@/components/home/use-placement-config";

/** Hero-гийн гол CTA — түвшин тогтоох тест (минутыг API-аас авна) */
export function PlacementHeroCta() {
  const config = usePlacementConfig();

  return (
    <div className="flex w-full justify-center sm:w-auto lg:justify-start">
      <Link href="/placement-test" className="btn-chunky w-full px-4 sm:w-auto">
        <ClipboardCheck className="h-5 w-5 shrink-0" aria-hidden />
        <span className="sm:hidden">Түвшингээ тогтоох</span>
        <span className="hidden sm:inline">{config ? `Түвшингээ ${config.estimatedMinutes} минутад тогтоох` : "Түвшингээ тогтоох"}</span>
      </Link>
    </div>
  );
}
