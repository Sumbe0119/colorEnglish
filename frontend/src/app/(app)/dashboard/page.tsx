// frontend/src/app/(app)/dashboard/page.tsx
// Хэрэглэгчийн самбар — server component: дүрмийн түвшний тоо/сэдвийг агуулгаас тооцоод (дүрмийн бүх өгөгдөл
// client bundle-д орохгүй) client самбарт дамжуулна. Нэвтрэлтийг (app)/layout шалгана.
import type { Metadata } from 'next';
import { HOME_LEVELS, TOTAL_GRAMMAR_RULES } from '@/components/home/grammar-levels';
import { DashboardView } from '@/components/dashboard/dashboard-view';

export const metadata: Metadata = {
  title: 'Миний самбар — ColorEnglish',
};

export default function DashboardPage() {
  return <DashboardView levels={HOME_LEVELS} totalRules={TOTAL_GRAMMAR_RULES} />;
}
