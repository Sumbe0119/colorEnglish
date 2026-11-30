// frontend/src/app/type-rush/layout.tsx
// Бичих уралдаан — зочинд ч нээлттэй (Duolingo маягаар): зочин 1 удаа туршина, нэвтэрсэн хэрэглэгч өдөрт 3 удаа,
// VIP хязгааргүй. Эрх дууссан үеийн дэлгэцийг (GamePlayBlocker) тоглоом өөрөө харуулна.
'use client';

import { GuestFriendlyLayout } from '@/components/layout/guest-access';

export default function TypeRushLayout({ children }: { children: React.ReactNode }) {
  return <GuestFriendlyLayout>{children}</GuestFriendlyLayout>;
}
