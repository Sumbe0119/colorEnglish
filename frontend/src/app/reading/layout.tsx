'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { BookOpen } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { GuestGate } from '@/components/layout/guest-access';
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

export default function ReadingLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuthStore();
  const pathname = usePathname();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" aria-hidden />
        <span className="sr-only">Ачаалж байна</span>
      </div>
    );
  }

  // Зочин: өгүүллэгийн жагсаалтыг үзнэ; өгүүллэг унших, үгийн сан, дасгал нь бүртгэл шаардана
  const guestBlocked = !user && pathname !== '/reading';

  return (
    <AppShell>
      <ReadingLockProvider>
        {guestBlocked ? (
          <GuestGate
            icon={BookOpen}
            title="Өгүүллэгийг бүртгүүлээд уншина"
            description="Өгүүллэгийн жагсаалтыг зочноор үзэж болно. Уншиж эхлэхийн тулд үнэгүй бүртгүүлээрэй."
            points={[
              'Үг дээр дарж монгол орчуулга, дуудлагыг харна',
              'Хадгалсан үгээ тоглоомоор давтана',
              'Уншсан явц тань хадгалагдана',
            ]}
          />
        ) : (
          <ReadingLockGuard>{children}</ReadingLockGuard>
        )}
      </ReadingLockProvider>
    </AppShell>
  );
}
