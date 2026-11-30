// frontend/src/app/leaderboard/layout.tsx
// Leaderboard — зочинд ч нээлттэй (backend зочинд нэрийн зөвхөн эхний үг, avatar-гүй буцаана)
'use client';

import { GuestFriendlyLayout } from '@/components/layout/guest-access';

export default function LeaderboardLayout({ children }: { children: React.ReactNode }) {
  return <GuestFriendlyLayout>{children}</GuestFriendlyLayout>;
}
