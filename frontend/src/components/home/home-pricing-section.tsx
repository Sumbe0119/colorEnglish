// frontend/src/components/home/home-pricing-section.tsx
// Үнийн хэсэг (admin-ийн идэвхтэй багц /subscriptions/plans) — нүүр хуудас болон /pricing хуваалцана
import { PublicPricingGrid } from "@/components/billing/public-pricing-grid";

export function HomePricingSection() {
  return (
    <section id="pricing" className="border-t border-ink-700 px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <h2 className="sr-only">Үнэ</h2>
        {/* Зочин → бүртгүүлсний дараа шууд төлбөр рүү; нэвтэрсэн бол /billing (grid өөрөө шийднэ) */}
        <PublicPricingGrid ctaHref="/register?next=%2Fbilling" ctaLabel="VIP авах" highlightIndex={1} />
      </div>
    </section>
  );
}
