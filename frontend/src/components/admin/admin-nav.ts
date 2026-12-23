import { BookOpen, ClipboardCheck, CreditCard, GraduationCap, Headphones, MonitorPlay, Percent, Plus, Receipt, Settings, Users } from 'lucide-react';

export const ADMIN_BROWSE_NAV = {
  href: '/admin',
  label: 'Өгүүллэгүүд',
  icon: BookOpen,
  isActive: (pathname: string) =>
    pathname === '/admin' || /^\/admin\/stories\/(?!new)[^/]+$/.test(pathname),
} as const;

export const ADMIN_CREATE_NAV = [
  {
    href: '/admin/stories/new',
    label: 'Шинэ өгүүллэг',
    shortLabel: 'Шинэ',
    icon: Plus,
    description: 'Өгүүллэг + үгийн орчуулга нэмэх',
  },
] as const;

export const ADMIN_CREATE_STEPS = ADMIN_CREATE_NAV.length;

/** Зөвхөн ADMIN рольд харагдах — төлбөр / хэрэглэгч */
export const ADMIN_MANAGE_NAV = [
  {
    href: '/admin/pricing',
    label: 'Төлбөрийн багц',
    shortLabel: 'Төлбөр',
    icon: CreditCard,
    isActive: (pathname: string) => pathname.startsWith('/admin/pricing'),
  },
  {
    href: '/admin/promo-codes',
    label: 'Хөнгөлөлтийн код',
    shortLabel: 'Промо',
    icon: Percent,
    isActive: (pathname: string) => pathname.startsWith('/admin/promo-codes'),
  },
  {
    href: '/admin/payments',
    label: 'Төлбөрийн түүх',
    shortLabel: 'Гүйлгээ',
    icon: Receipt,
    isActive: (pathname: string) => pathname.startsWith('/admin/payments'),
  },
  {
    href: '/admin/online-classes',
    label: 'Online анги',
    shortLabel: 'Online',
    icon: MonitorPlay,
    isActive: (pathname: string) => pathname.startsWith('/admin/online-classes'),
  },
  {
    href: '/admin/placement-tests',
    label: 'Түвшин тогтоох тест',
    shortLabel: 'Тест',
    icon: ClipboardCheck,
    isActive: (pathname: string) => pathname.startsWith('/admin/placement-tests'),
  },
  {
    href: '/admin/users',
    label: 'Хэрэглэгчид',
    shortLabel: 'Хэрэглэгч',
    icon: Users,
    isActive: (pathname: string) => pathname.startsWith('/admin/users'),
  },
  {
    href: '/admin/listening',
    label: 'Сонсох тоглоом',
    shortLabel: 'Сонсох',
    icon: Headphones,
    isActive: (pathname: string) => pathname.startsWith('/admin/listening'),
  },
] as const;

/** Зөвхөн ADMIN рольд харагдах — гаднаас ирсэн хүсэлтүүд (багшийн CV г.м.) */
export const ADMIN_INBOX_NAV = [
  {
    href: '/admin/teacher-applications',
    label: 'Багшийн CV',
    shortLabel: 'CV',
    icon: GraduationCap,
    isActive: (pathname: string) => pathname.startsWith('/admin/teacher-applications'),
  },
] as const;

/** Зөвхөн ADMIN рольд харагдах — сайт даяарх тохиргоо (улирлын theme г.м.) */
export const ADMIN_SITE_NAV = [
  {
    href: '/admin/site-settings',
    label: 'Сайтын тохиргоо',
    shortLabel: 'Тохиргоо',
    icon: Settings,
    isActive: (pathname: string) => pathname.startsWith('/admin/site-settings'),
  },
] as const;
