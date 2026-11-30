// frontend/src/app/listening/layout.tsx
// Сонсох тоглоом — клипийн жагсаалт, клип тоглуулах нь зочинд ч нээлттэй (зочин нэг клип туршина, юу ч хадгалагдахгүй).
// Тоглолтын эрх (зочны туршилт / өдөрт 3 / VIP) клипийн хуудсанд useGamePlayAccess + GamePlayBlocker-оор шалгагдана.
'use client';

import { GuestFriendlyLayout } from '@/components/layout/guest-access';

export default function ListeningLayout({ children }: { children: React.ReactNode }) {
  return <GuestFriendlyLayout>{children}</GuestFriendlyLayout>;
}
