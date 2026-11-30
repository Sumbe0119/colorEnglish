// frontend/src/app/type-rush/page.tsx
// Хуудас бүхэлдээ 2D тоглоом — гарчиг, тайлбар нь тоглоомын эхлэх дэлгэц дотор.
'use client';

import { useAuthStore } from '@/store/auth-store';
import { TypeRushGame } from '@/components/type-rush/type-rush-game';

export default function TypeRushPage() {
  const user = useAuthStore((s) => s.user);
  // Нэвтрэх / гарахад socket-ийг шинэ таних тэмдгээр (гишүүн ↔ зочин) дахин холбоно
  return <TypeRushGame key={user?.id ?? 'guest'} playerName={user?.firstName?.trim() || 'Та'} userId={user?.id ?? ''} />;
}
