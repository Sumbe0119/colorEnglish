import Image from "next/image";
import Link from "next/link";
import { HOME_LEVEL_LINKS, HOME_NAV_GROUPS } from "@/components/home/home-nav-links";
import { MongoliaDotMap } from "@/components/home/mongolia-dot-map";
import { ThemeToggle } from "@/components/home/theme-toggle";

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  const className = "text-sm text-mist-400 transition-colors hover:text-mist-50";
  return href.startsWith("#") ? (
    <a href={href} className={className}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

/** Нүүр хуудсын footer — зүүн талд Монголын цэгэн газрын зураг, баруун талд бүлэг бүрийн холбоос */
export function HomeFooter() {
  // "Түвшин" бүлэгт A1–C1-ийн дүрмийн хуудсуудыг нэмнэ
  const columns = HOME_NAV_GROUPS.map((g) =>
    g.id === "levels"
      ? { ...g, items: [...g.items, ...HOME_LEVEL_LINKS.map((l) => ({ href: l.href, label: `${l.code} — ${l.name}` }))] }
      : g,
  );

  return (
    <footer className="border-t-2 border-ink-700 px-6 pb-28 pt-16 sm:pb-24">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Зүүн: brand + газрын зураг */}
        <div>
          <Link href="/" className="inline-flex items-center gap-2" aria-label="Color English — нүүр">
            <Image src="/logo/mobile-logo.png" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
            <span className="font-display text-lg font-extrabold text-mist-50">
              Color<span className="text-brand">English</span>
            </span>
          </Link>
          <p className="mt-3 max-w-sm text-pretty text-sm leading-relaxed text-mist-400">
            Монгол хэлээр тайлбарласан, өгүүлбэрийн бүтцийг өнгөөр ойлгуулдаг Англи хэлний сургалт.
          </p>
          <figure className="mt-8 max-w-md">
            <MongoliaDotMap className="h-auto w-full" />
          </figure>
        </div>

        {/* Баруун: холбоосууд */}
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {columns.map((g) => (
            <nav key={g.id} aria-label={g.label}>
              <h2 className="mb-3 font-display text-sm font-extrabold text-mist-50">{g.label}</h2>
              <ul className="space-y-2">
                {g.items.map((item) => (
                  <li key={item.href + item.label}>
                    <FooterLink href={item.href}>{item.label}</FooterLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="mx-auto mt-14 flex max-w-6xl flex-col gap-4 border-t-2 border-ink-700 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-mist-500">© 2026 ColorEnglish 🇲🇳</p>
        <ThemeToggle showLabels />
      </div>
    </footer>
  );
}
