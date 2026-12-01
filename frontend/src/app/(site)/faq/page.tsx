import type { Metadata } from 'next';
import { SitePageTitle } from '@/components/home/site-header';
import { FaqSection } from '@/components/home/faq-section';
import { HOME_FAQ } from '@/components/home/faq-data';

export const metadata: Metadata = {
  title: 'Асуулт хариулт — ColorEnglish',
  description: 'ColorEnglish-ийн талаар түгээмэл асуултууд.',
};

export default function FaqPage() {
  return (
    <>
      <SitePageTitle title="Асуулт хариулт" />
      <FaqSection id="faq" items={HOME_FAQ} />
    </>
  );
}
