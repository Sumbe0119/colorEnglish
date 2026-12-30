// frontend/src/lib/use-online-enrollment-open.ts
// Элсэлт нээлттэй онлайн анги байгаа эсэх — sidebar болон mobile цэс хамтдаа ашиглана.
'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { fetchOnlineClasses } from '@/lib/online-class-services';
import { useAuthStore } from '@/store/auth-store';

const STALE_MS = 5 * 60 * 1000;

// Цэс хоёр газар зурагддаг тул хүсэлтийг модулийн түвшинд хуваалцана
let cache: { at: number; promise: Promise<boolean> } | null = null;

function loadEnrollmentOpen() {
  if (!cache || Date.now() - cache.at > STALE_MS) {
    cache = {
      at: Date.now(),
      promise: fetchOnlineClasses()
        .then((classes) => classes.some((c) => c.enrollState === 'OPEN'))
        // Чимэглэлийн мэдээлэл тул алдааг хэрэглэгчид харуулахгүй
        .catch(() => false),
    };
  }
  return cache.promise;
}

export function useOnlineEnrollmentOpen() {
  const authLoading = useAuthStore((s) => s.isLoading);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Хуудас солигдох бүрд шалгана; хүсэлт 5 минутад нэгээс олон явахгүй
  useEffect(() => {
    if (authLoading) return;
    let alive = true;
    void loadEnrollmentOpen().then((v) => {
      if (alive) setOpen(v);
    });
    return () => {
      alive = false;
    };
  }, [authLoading, pathname]);

  return open;
}
