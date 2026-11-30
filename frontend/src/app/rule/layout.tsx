// frontend/src/app/rule/layout.tsx
'use client';

import { GuestFriendlyLayout } from '@/components/layout/guest-access';

/**
 * Дүрмийн хичээл — зочинд ч нээлттэй (агуулга статик, явцыг backend зочинд "шинэ хэрэглэгч" байдлаар буцаана).
 * Эхний хичээлүүд үнэгүй тул бүх хэсгийг VIP-ээр хаахгүй — хичээл бүрийн түгжээг GrammarLevelPage шийднэ.
 * Зочны "үзсэн", шалгалтын оноог хадгалахгүй (бүртгүүлэх урилга харуулна).
 */
export default function RuleLayout({ children }: { children: React.ReactNode }) {
  return <GuestFriendlyLayout>{children}</GuestFriendlyLayout>;
}
