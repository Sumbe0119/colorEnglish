import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, BookOpen, FileCheck2, Gamepad2, GraduationCap, Headphones, Trophy, type LucideIcon } from 'lucide-react';
import { ThemeToggle } from '@/components/home/theme-toggle';
import { SantaHat } from '@/components/seasonal/santa-hat';

/** Бүртгүүлэхгүйгээр (зочноор) нээгдэх хэсгүүд */
const GUEST_LINKS: { href: string; label: string; desc: string; icon: LucideIcon; tone: string }[] = [
  { href: '/rule', label: 'Дүрмийн хичээл', desc: 'A1–C1, монгол тайлбартай', icon: GraduationCap, tone: 'border-subject/50 bg-subject/15 text-subject' },
  { href: '/reading', label: 'Өгүүллэгүүд', desc: 'Сонирхолтой өгүүллэгийн сан', icon: BookOpen, tone: 'border-verb/50 bg-verb/15 text-verb' },
  { href: '/listening', label: 'Сонсох дасгал', desc: 'Бодит ярианы бичлэгүүд', icon: Headphones, tone: 'border-object/50 bg-object/15 text-object' },
  { href: '/sentence-builder', label: 'Тоглоомууд', desc: 'Тоглож байгаад сурна', icon: Gamepad2, tone: 'border-modifier/50 bg-modifier/15 text-modifier' },
  { href: '/leaderboard', label: 'Тэргүүлэгчид', desc: 'Шилдэг тоглогчид', icon: Trophy, tone: 'border-brand/50 bg-brand/15 text-brand' },
  { href: '/esh', label: 'ЭЕШ бэлтгэл', desc: 'Хувилбаруудыг үзэх', icon: FileCheck2, tone: 'border-object/50 bg-object/15 text-object' },
];

/** Нэвтрэх / бүртгүүлэх / нууц үг сэргээх / баталгаажуулах хуудсуудын нийтлэг layout (нүүр хуудастай ижил theme) */
export function AuthLayout({
  children,
  footerText,
  footerLinkText,
  footerLinkHref,
}: {
  children: React.ReactNode;
  footerText?: string;
  footerLinkText?: string;
  footerLinkHref?: string;
}) {
  return (
    <div className="themeable min-h-dvh pt-[env(safe-area-inset-top)]">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2" aria-label="Color English — нүүр">
          <span className="relative inline-flex shrink-0">
            <Image src="/logo/mobile-logo.png" alt="" width={36} height={36} className="h-9 w-9 rounded-xl" priority />
            <SantaHat />
          </span>
          <span className="font-display text-lg font-extrabold text-mist-50">
            Color<span className="text-brand">English</span>
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle className="hidden sm:inline-flex" />
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-bold text-mist-300 transition-colors hover:text-mist-50">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Нүүр хуудас
          </Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl items-start gap-10 px-4 pb-16 pt-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:pt-10">
        {/* Форм — mobile дээр эхэнд */}
        <section className="order-1 mx-auto w-full max-w-md lg:order-2">
          <div className="rounded-[22px] border border-ink-700 bg-ink-900 p-4 shadow-card sm:p-8">{children}</div>
          {footerText && footerLinkText && footerLinkHref ? (
            <p className="mt-6 text-center text-sm text-mist-400">
              {footerText}{' '}
              <Link href={footerLinkHref} className="font-bold text-brand hover:text-brand-hover">
                {footerLinkText}
              </Link>
            </p>
          ) : null}
        </section>

        {/* Зочноор үзэх */}
        <section aria-labelledby="guest-title" className="order-2 lg:order-1">
          <p className="ce-kicker mb-3">Бүртгүүлэхгүйгээр</p>
          <h2 id="guest-title" className="text-balance font-display text-3xl font-extrabold text-mist-50 md:text-4xl">
            Зочноор хичээл үзэх
          </h2>
          <p className="mt-3 max-w-md text-pretty text-mist-300">
            Хичээл, өгүүллэг, тоглоомуудыг зочноор үзэж болно. Явцаа хадгалж, тоглоомд оноо авахдаа бүртгүүлээрэй.
          </p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {GUEST_LINKS.map(({ href, label, desc, icon: Icon, tone }) => (
              <li key={href}>
                <Link href={href} className="group flex h-full items-center gap-3 rounded-xl border border-transparent p-2 transition-colors hover:border-ink-700 hover:bg-ink-900">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${tone}`}>
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display font-extrabold text-mist-50">{label}</span>
                    <span className="block text-xs text-mist-400">{desc}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 sm:hidden">
            <ThemeToggle showLabels />
          </div>
        </section>
      </main>
    </div>
  );
}
