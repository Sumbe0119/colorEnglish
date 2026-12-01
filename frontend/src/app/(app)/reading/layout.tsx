'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  ReadingLockProvider,
  useReadingLock,
} from '@/components/reading/reading-lock';

/**
 * Хаалтын хугацаанд өгүүллэгийн дэд хуудсууд (/reading/[id], read, practice)
 * руу шууд URL-аар орохыг зогсоож, жагсаалт дээр анхааруулга харуулна.
 */
function ReadingLockGuard({ children }: { children: React.ReactNode }) {
  const { locked, showNotice } = useReadingLock();
  const pathname = usePathname();
  const router = useRouter();

  const isStoryRoute =
    pathname.startsWith('/reading/') && !pathname.startsWith('/reading/words');

  useEffect(() => {
    if (!locked || !isStoryRoute) return;
    showNotice();
    router.replace('/reading');
  }, [locked, isStoryRoute, showNotice, router]);

  if (locked && isStoryRoute) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      </div>
    );
  }

  return <>{children}</>;
}

/**
 * AppShell болон зочны хандалтыг (жагсаалт нээлттэй, бусад нь бүртгэл шаардана) (app)/layout + lib/app-routes шийднэ.
 */
export default function ReadingLayout({ children }: { children: React.ReactNode }) {
  return (
    <ReadingLockProvider>
      <ReadingLockGuard>{children}</ReadingLockGuard>
    </ReadingLockProvider>
  );
}
