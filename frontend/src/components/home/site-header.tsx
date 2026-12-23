// frontend/src/components/home/site-header.tsx
// Нийтийн хуудсуудын (нүүр, тоглоом, түвшин, үнэ, FAQ…) нийтлэг header — app/(site)/layout.tsx
import Image from "next/image";
import Link from "next/link";
import { HomeMobileNav } from "@/components/home/home-mobile-nav";
import { HomeMegaMenu } from "@/components/home/home-mega-menu";
import { ThemeToggle } from "@/components/home/theme-toggle";
import { HomeHeaderAuth } from "@/components/home/home-auth-actions";
import { SantaHat } from "@/components/seasonal/santa-hat";
import { NewYearRibbon } from "@/components/seasonal/new-year-ribbon";

export function SiteHeader() {
  return (
    <>
      {/* Шинэ жилийн мэндчилгээ — admin-аас унтраавал гарахгүй */}
      <NewYearRibbon />
      <header className="sticky top-0 z-50 border-b border-ink-700 bg-ink-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-2 py-4 sm:gap-6 sm:px-4">
          {/* logo.png-ийн бичиг цагаан тул цайвар theme-д icon + текст */}
          <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="ColorEnglish — нүүр хуудас">
            <span className="relative inline-flex shrink-0">
              <Image src="/logo/mobile-logo.png" alt="" width={36} height={36} className="h-9 w-9 rounded-xl" priority />
              <SantaHat />
            </span>
            <span className="font-display text-lg font-extrabold leading-none text-mist-50">
              Color<span className="text-brand">English</span>
            </span>
          </Link>
          <HomeMegaMenu />
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <ThemeToggle className="hidden xl:inline-flex" />
            <HomeHeaderAuth />
            <HomeMobileNav />
          </div>
        </div>
      </header>
    </>
  );
}

/** Дэд хуудасны жижиг замчлал — h1 нь энд (хэсгүүд өөрсдөө h2 гарчигтай) */
export function SitePageTitle({ title }: { title: string }) {
  return (
    <nav aria-label="Замчлал" className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
      <ol className="flex items-center gap-2 text-sm text-mist-400">
        <li>
          <Link href="/" className="inline-flex min-h-11 items-center hover:text-mist-50">
            Нүүр
          </Link>
        </li>
        <li aria-hidden>/</li>
        <li>
          <h1 aria-current="page" className="font-bold text-mist-100">{title}</h1>
        </li>
      </ol>
    </nav>
  );
}
