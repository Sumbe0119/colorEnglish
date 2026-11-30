// frontend/src/app/draw-guess/layout.tsx
// Зураг таах — зочинд ч нээлттэй (Duolingo маягаар): зочин 1 удаа туршина, нэвтэрсэн хэрэглэгч өдөрт 3 удаа,
// VIP хязгааргүй. Эрх дууссан үеийн дэлгэцийг (GamePlayBlocker) тоглоом өөрөө харуулна.
'use client';

import { GuestFriendlyLayout } from '@/components/layout/guest-access';

export default function DrawGuessLayout({ children }: { children: React.ReactNode }) {
  return <GuestFriendlyLayout>{children}</GuestFriendlyLayout>;
}
