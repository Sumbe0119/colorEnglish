"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { getMe, needsLearningStyleSurvey } from "@/lib/services";
import { safeNextPath } from "@/lib/safe-next";
import { useAuthStore } from "@/store/auth-store";
import type { AuthResponse } from "@/types/auth";

/**
 * Нэвтэрсний дараах чиглүүлэлт — и-мэйл/нууц үг ба Google нэвтрэлт хоёулаа ашиглана.
 * onboarding дуусаагүй → /onboarding, ?next= байвал тэнд, үгүй бол суралцах арга барил эсвэл /dashboard (хаанаас эхлэхийг тэнд заана).
 */
export function useFinishLogin() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);

  return useCallback(
    async (data: AuthResponse) => {
      setSession(data.user, data.accessToken);
      const me = await getMe();
      const profile = me.profile;
      const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
      // ?next= (жишээ нь "VIP авах" → /billing, зочны урилгаас буцах хуудас) нь onboarding-оос түрүүлнэ —
      // хэрэглэгчийн зорилгыг тасалдуулахгүй. Onboarding дуусаагүй бол дараагийн нэвтрэлтэд тийш нь чиглүүлнэ.
      // (Onboarding-ийн судалгааг нэвтрэхээс өмнө бөглөсөн бол next=/onboarding ирнэ.)
      if (next) router.push(next);
      else if (!profile?.onboardingCompleted) router.push("/onboarding");
      else if (needsLearningStyleSurvey(profile)) router.push("/learning-style?next=/dashboard");
      else router.push("/dashboard");
    },
    [router, setSession],
  );
}
