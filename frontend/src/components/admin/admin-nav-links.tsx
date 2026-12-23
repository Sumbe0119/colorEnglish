'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ADMIN_BROWSE_NAV, ADMIN_CREATE_NAV, ADMIN_INBOX_NAV, ADMIN_MANAGE_NAV, ADMIN_SITE_NAV } from '@/components/admin/admin-nav';

const linkClass = (active: boolean) =>
  `flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
    active ? 'bg-brand/10 font-bold text-subject' : 'text-mist-300 hover:bg-ink-700 hover:text-mist-50'
  }`;

/** Sidebar болон mobile drawer-т хуваалцах admin цэс */
export function AdminNavLinks({ role, onNavigate }: { role: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  const BrowseIcon = ADMIN_BROWSE_NAV.icon;

  return (
    <>
      <Link aria-current={ADMIN_BROWSE_NAV.isActive(pathname) ? 'page' : undefined} href={ADMIN_BROWSE_NAV.href} onClick={onNavigate} className={linkClass(ADMIN_BROWSE_NAV.isActive(pathname))}>
        <BrowseIcon className="h-4 w-4" />
        {ADMIN_BROWSE_NAV.label}
      </Link>
      {ADMIN_CREATE_NAV.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} onClick={onNavigate} aria-current={pathname === href ? 'page' : undefined} className={linkClass(pathname === href)}>
          <Icon className="h-4 w-4" />
          {label}
        </Link>
      ))}

      {role === 'ADMIN' && (
        <>
          <div className="px-3 pb-1 pt-4 text-xs font-bold tracking-wide text-mist-500">Төлбөр</div>
          {ADMIN_MANAGE_NAV.map(({ href, label, icon: Icon, isActive }) => (
            <Link key={href} href={href} onClick={onNavigate} aria-current={isActive(pathname) ? 'page' : undefined} className={linkClass(isActive(pathname))}>
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}

          <div className="px-3 pb-1 pt-4 text-xs font-bold tracking-wide text-mist-500">Хүсэлт</div>
          {ADMIN_INBOX_NAV.map(({ href, label, icon: Icon, isActive }) => (
            <Link key={href} href={href} onClick={onNavigate} aria-current={isActive(pathname) ? 'page' : undefined} className={linkClass(isActive(pathname))}>
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}

          <div className="px-3 pb-1 pt-4 text-xs font-bold tracking-wide text-mist-500">Сайт</div>
          {ADMIN_SITE_NAV.map(({ href, label, icon: Icon, isActive }) => (
            <Link key={href} href={href} onClick={onNavigate} aria-current={isActive(pathname) ? 'page' : undefined} className={linkClass(isActive(pathname))}>
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </>
      )}
    </>
  );
}

/** Admin хэсгээс хэрэглэгчийн (суралцагчийн) хэсэг рүү буцах */
export function AdminBackToAppLink({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      href="/reading"
      onClick={onNavigate}
      className="flex items-center gap-2 rounded-xl border border-ink-600 px-3 py-2.5 text-sm text-mist-200 transition-colors hover:border-brand/40 hover:bg-ink-800 hover:text-mist-50"
    >
      <ArrowLeft className="h-4 w-4" />
      Хэрэглэгчийн хэсэг рүү буцах
    </Link>
  );
}

/** Одоогийн admin хуудасны нэр (mobile header-т) */
export function useAdminNavTitle() {
  const pathname = usePathname();
  if (ADMIN_BROWSE_NAV.isActive(pathname)) return ADMIN_BROWSE_NAV.label;
  const create = ADMIN_CREATE_NAV.find((item) => item.href === pathname);
  if (create) return create.label;
  const manage = ADMIN_MANAGE_NAV.find((item) => item.isActive(pathname));
  if (manage) return manage.label;
  const inbox = ADMIN_INBOX_NAV.find((item) => item.isActive(pathname));
  if (inbox) return inbox.label;
  const site = ADMIN_SITE_NAV.find((item) => item.isActive(pathname));
  return site?.label ?? null;
}
