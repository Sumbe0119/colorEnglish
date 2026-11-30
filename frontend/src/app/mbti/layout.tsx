// frontend/src/app/mbti/layout.tsx
// Зан чанарын тест — үр дүнг профайлд хадгалдаг тул бүртгэл шаардана; зочинд тайлбар + урилга.
'use client';

import { Sparkles } from 'lucide-react';
import { AccountRequiredLayout } from '@/components/layout/guest-access';

export default function MbtiLayout({ children }: { children: React.ReactNode }) {
  return (
    <AccountRequiredLayout
      gate={{
        icon: Sparkles,
        title: 'Зан чанарын тест',
        description: 'Зан чанарын төрлөө тодорхойлж, өөрт тохирох суралцах зөвлөмж аваарай. Үр дүн профайлд тань хадгалагдана.',
        points: ['Богино асуултууд', 'Зан чанарын төрөл, тайлбар', 'Суралцахад өгөх зөвлөмж'],
      }}
    >
      {children}
    </AccountRequiredLayout>
  );
}
