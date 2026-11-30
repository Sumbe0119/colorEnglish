// frontend/src/app/sentence-builder/layout.tsx
// Тоглоом — зочин ч орж нэг удаа туршиж тоглоно (оноо, эзэмшил хадгалагдахгүй). Нэвтэрсэн хэрэглэгч өдөрт 3 тоглолт,
// VIP хязгааргүй — эрхийг тоглоом өөрөө (useGamePlayAccess / GamePlayBlocker) шалгана.
'use client';

import { GuestFriendlyLayout } from '@/components/layout/guest-access';

export default function SentenceBuilderLayout({ children }: { children: React.ReactNode }) {
  return <GuestFriendlyLayout>{children}</GuestFriendlyLayout>;
}
