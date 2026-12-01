// frontend/src/app/(app)/layout.tsx
// Нэвтэрсний дараах апп-ын нэг layout — AppShell (sidebar, header) хэсэг хооронд шилжихэд дахин ачаалагдахгүй.
// Зочны хандалтыг lib/app-routes.ts шийднэ: open → хуудас, gated → урилга, login → /login?next=…
'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { resolveAppRoute } from '@/lib/app-routes';
import { AppShell } from '@/components/layout/app-shell';
import { GuestGate } from '@/components/layout/guest-access';
import { withNext } from '@/components/layout/guest-shell-cta';

function Spinner({ fullScreen }: { fullScreen?: boolean }) {
  return (
    <div className={`flex items-center justify-center ${fullScreen ? 'min-h-screen' : 'py-20'}`} role="status">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" aria-hidden />
      <span className="sr-only">Ачаалж байна</span>
    </div>
  );
}

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  const pathname = usePathname();
  const router = useRouter();
  const route = resolveAppRoute(pathname);
  const mustLogin = !isLoading && !user && route.access === 'login';

  useEffect(() => {
    if (mustLogin) router.replace(withNext('/login', pathname));
  }, [mustLogin, pathname, router]);

  // Session сэргээгдэх хүртэл — AppShell нь хэрэглэгчээс хамаарч (цэс, VIP card) өөр харагддаг
  if (isLoading) return <Spinner fullScreen />;

  let content = children;
  if (mustLogin) content = <Spinner />;
  else if (!user && route.access === 'gated' && route.gate) content = <GuestGate {...route.gate} />;

  return <AppShell>{content}</AppShell>;
}
