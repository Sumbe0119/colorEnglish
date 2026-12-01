import type { Metadata } from 'next';
import { SitePageTitle } from '@/components/home/site-header';
import { GamesSection } from '@/components/home/games-section';
import { CommunitySection } from '@/components/home/community-section';

export const metadata: Metadata = {
  title: 'Тоглоомууд — ColorEnglish',
  description: 'Англи хэлийг тоглоомоор бататга: өгүүлбэр бүтээх, бичих уралдаан, олс татах, зураг таах, сонсох. Шилдэг тоглогчид.',
};

export default function GamesPage() {
  return (
    <>
      <SitePageTitle title="Тоглоомууд" />
      <GamesSection />
      <CommunitySection />
    </>
  );
}
