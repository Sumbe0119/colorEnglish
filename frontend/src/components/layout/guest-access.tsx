"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock, type LucideIcon } from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import { AppShell } from "@/components/layout/app-shell";
import { withNext } from "@/components/layout/guest-shell-cta";

/**
 * Зочинд ч нээлттэй хэсгийн layout — /login руу шилжүүлэхгүй.
 * Бүртгэл шаардах үйлдлийг хуудас өөрөө GuestGate-ээр хаана.
 */
export function GuestFriendlyLayout({ children }: { children: React.ReactNode }) {
  const isLoading = useAuthStore((s) => s.isLoading);
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" aria-hidden />
        <span className="sr-only">Ачаалж байна</span>
      </div>
    );
  }
  return <AppShell>{children}</AppShell>;
}

/**
 * Бүртгэл шаардах хэсгийн layout (онлайн тоглоом, тест) — зочинд AppShell дотор GuestGate (тайлбар + урилга),
 * нэвтэрсэн хэрэглэгчид жинхэнэ хуудас. /login руу шууд шидэхгүй тул цэсээр чөлөөтэй аялна.
 */
export function AccountRequiredLayout({
  children,
  gate,
}: {
  children: React.ReactNode;
  gate: { title: string; description: string; icon?: LucideIcon; points?: string[] };
}) {
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" aria-hidden />
        <span className="sr-only">Ачаалж байна</span>
      </div>
    );
  }
  return <AppShell>{user ? children : <GuestGate {...gate} />}</AppShell>;
}

export function useIsGuest() {
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  return !isLoading && !user;
}

/** Бүртгэл шаардах хэсгийн оронд — юу болохыг тайлбарлаж, бүртгүүлэх / нэвтрэх руу чиглүүлнэ */
export function GuestGate({
  title,
  description,
  icon: Icon = Lock,
  points,
  children,
}: {
  title: string;
  description: string;
  icon?: LucideIcon;
  /** Бүртгүүлбэл юу авах вэ */
  points?: string[];
  children?: React.ReactNode;
}) {
  const pathname = usePathname();
  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:py-16">
      <div className="card-chunky p-6 text-center sm:p-8">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-b-4 border-brand/40 bg-brand/10 text-brand">
          <Icon className="h-7 w-7" aria-hidden />
        </span>
        <h1 className="mt-5 text-balance font-display text-2xl font-extrabold text-mist-50">{title}</h1>
        <p className="mx-auto mt-2 max-w-md text-pretty text-mist-300">{description}</p>
        {points && points.length > 0 && (
          <ul className="mx-auto mt-5 max-w-sm space-y-2 text-left">
            {points.map((p) => (
              <li key={p} className="flex gap-2 text-sm text-mist-300">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
        )}
        {children}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href={withNext("/register", pathname)} className="btn-chunky">
            Үнэгүй бүртгүүлэх
          </Link>
          <Link href={withNext("/login", pathname)} className="btn-chunky-ghost">
            Нэвтрэх
          </Link>
        </div>
      </div>
    </div>
  );
}
