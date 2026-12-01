"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";
import { safeNextPath } from "@/lib/safe-next";

/**
 * Аль хэдийн нэвтэрсэн хэрэглэгч /login, /register руу орвол ?next= эсвэл /dashboard руу шилжүүлнэ.
 * Зөвхөн хуудас нээгдэх үеийн session-ийг шалгана — энэ хуудсан дээр нэвтэрсний дараах чиглүүлэлтийг
 * (onboarding г.м.) useFinishLogin шийддэг тул түүнтэй уралдахгүй.
 */
export function RedirectIfSignedIn() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  const checked = useRef(false);

  useEffect(() => {
    if (isLoading || checked.current) return;
    checked.current = true;
    if (!user) return;
    const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
    router.replace(next ?? "/dashboard");
  }, [isLoading, user, router]);

  return null;
}
