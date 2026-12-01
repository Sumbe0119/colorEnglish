// frontend/src/app/(site)/layout.tsx
// Нийтийн танилцуулах хуудсууд — нүүр, тоглоомууд, түвшин, өөрийгөө таних, үнэ, FAQ. Нэг header + footer.
import { SiteHeader } from '@/components/home/site-header';
import { HomeFooter } from '@/components/home/home-footer';
import { ScrollToTopButton } from '@/components/ui/scroll-to-top-button';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    // Theme (light / dark / system) нь html[data-theme]-ээр бүх апп-д үйлчилнэ — ThemeProvider
    <div className="themeable min-h-screen">
      <SiteHeader />
      <main>{children}</main>
      <HomeFooter />
      <ScrollToTopButton />
    </div>
  );
}
