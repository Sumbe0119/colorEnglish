import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { SitePageTitle } from '@/components/home/site-header';
import { LearningStyleSection } from '@/components/home/learning-style-section';

export const metadata: Metadata = {
  title: 'Өөрийгөө таних — ColorEnglish',
  description: 'Суралцах арга барил болон зан чанарын төрлөө тодорхойлж, өөрт тохирох суралцах зөвлөмж аваарай.',
};

export default function DiscoverPage() {
  return (
    <>
      <SitePageTitle title="Өөрийгөө таних" />
      <LearningStyleSection />
      <section className="border-t border-ink-700 px-6 py-16">
        <Link href="/mbti" className="card-chunky group mx-auto flex max-w-3xl items-center gap-4 p-6 transition-colors hover:border-ink-500">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-verb/40 bg-verb/10 text-verb">
            <Sparkles className="h-6 w-6" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg font-extrabold text-mist-50">Зан чанарын тест</span>
            <span className="mt-1 block text-sm text-mist-300">Зан чанарын төрлөө мэдэж, өөрт тохирох суралцах зөвлөмж аваарай.</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-mist-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden />
        </Link>
      </section>
    </>
  );
}
