import type { Metadata } from 'next';
import { SitePageTitle } from '@/components/home/site-header';
import { LevelPathSection } from '@/components/home/level-path-section';
import { PlacementTestSection } from '@/components/home/placement-test-section';

export const metadata: Metadata = {
  title: 'Түвшний зам A1–C1 — ColorEnglish',
  description: 'A1-ээс C1 хүртэл түвшин бүрт юу сурах вэ. Нэвтрэхгүйгээр түвшин тогтоох тест өгөөрэй.',
};

export default function LevelsPage() {
  return (
    <>
      <SitePageTitle title="Түвшин" />
      <LevelPathSection />
      <PlacementTestSection />
    </>
  );
}
