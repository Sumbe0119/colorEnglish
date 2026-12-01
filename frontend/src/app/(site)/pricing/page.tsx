import type { Metadata } from 'next';
import { SitePageTitle } from '@/components/home/site-header';
import { HomePricingSection } from '@/components/home/home-pricing-section';

export const metadata: Metadata = {
  title: 'Үнэ — ColorEnglish',
  description: 'ColorEnglish VIP багцууд, өдөрт ногдох үнэ.',
};

export default function PricingPage() {
  return (
    <>
      <SitePageTitle title="Үнэ" />
      <HomePricingSection />
    </>
  );
}
