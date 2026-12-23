'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/store/auth-store';
import { restoreSession } from '@/lib/services';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const setSession = useAuthStore(s => s.setSession);
  const clearSession = useAuthStore(s => s.clearSession);
  const isLoading = useAuthStore(s => s.isLoading);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      useAuthStore.setState({ isLoading: true });
      const session = await restoreSession();
      if (cancelled) return;
      if (session) {
        setSession(session.user, session.accessToken);
      } else {
        clearSession();
      }
      useAuthStore.setState({ isLoading: false, isHydrated: true });
    })();
    return () => {
      cancelled = true;
    };
  }, [setSession, clearSession]);

  if (isLoading) {
    return (
      <div role="status" aria-label="Ачаалж байна" className="flex min-h-dvh items-center justify-center">
        <div className="w-full max-w-md space-y-4 px-6 motion-safe:animate-pulse" aria-hidden>
          <div className="h-6 w-1/3 rounded-lg bg-brand/25" />
          <div className="h-3 rounded bg-mist-400/20" />
          <div className="h-3 w-2/3 rounded bg-mist-400/20" />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
