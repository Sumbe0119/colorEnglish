// frontend/src/app/draw-guess/page.tsx
// Хуудас бүхэлдээ 2D тоглоом — гарчиг, дүрэм нь тоглоомын эхлэх давхарга дотор.
'use client';

import { useAuthStore } from '@/store/auth-store';
import { DrawGuessGame } from '@/components/draw-guess/draw-guess-game';

export default function DrawGuessPage() {
  const user = useAuthStore((s) => s.user);
  // Нэвтрэх / гарахад socket-ийг шинэ таних тэмдгээр (гишүүн ↔ зочин) дахин холбоно
  return <DrawGuessGame key={user?.id ?? 'guest'} userId={user?.id ?? ''} playerName={user?.firstName?.trim() || 'Та'} />;
}
