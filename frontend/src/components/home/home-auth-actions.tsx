"use client";

import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { useAuthStore } from "@/store/auth-store";

/** Нэвтэрсэн эсэх (session сэргээгдэх хүртэл зочин гэж үзнэ — SSR-тэй ижил) */
function useSignedIn() {
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  return !isLoading && Boolean(user);
}

/** Нүүр хуудасны header: зочинд «Нэвтрэх / Бүртгүүлэх», нэвтэрсэн хэрэглэгчид «Миний самбар» */
export function HomeHeaderAuth() {
  const signedIn = useSignedIn();
  if (signedIn) {
    return (
      <Link href="/dashboard" className="btn-chunky inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm sm:px-4">
        <LayoutDashboard className="h-4 w-4" aria-hidden />
        <span className="hidden sm:inline">Миний самбар</span>
        <span className="sm:hidden">Самбар</span>
      </Link>
    );
  }
  return (
    <>
      <Link href="/login" className="hidden whitespace-nowrap text-sm font-bold text-mist-300 transition-colors hover:text-mist-50 sm:inline">
        Нэвтрэх
      </Link>
      {/* Утсан дээр drawer цэсэнд байгаа тул header-т давхардуулахгүй */}
      <Link href="/register" className="btn-chunky hidden whitespace-nowrap rounded-xl px-3 py-2 text-sm sm:inline-flex sm:px-4">
        Бүртгүүлэх
      </Link>
    </>
  );
}

/** Нүүр хуудасны mobile drawer-ийн дээд товчнууд */
export function HomeMobileAuth({ onNavigate }: { onNavigate: () => void }) {
  const signedIn = useSignedIn();
  if (signedIn) {
    return (
      <div className="mb-3">
        <Link href="/dashboard" onClick={onNavigate} className="btn-chunky flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm">
          <LayoutDashboard className="h-4 w-4" aria-hidden />
          Миний самбар
        </Link>
      </div>
    );
  }
  return (
    <div className="mb-3 grid grid-cols-2 gap-2">
      <Link href="/login" onClick={onNavigate} className="btn-chunky-ghost px-4 py-2.5 text-sm">
        Нэвтрэх
      </Link>
      <Link href="/register" onClick={onNavigate} className="btn-chunky px-4 py-2.5 text-sm">
        Бүртгүүлэх
      </Link>
    </div>
  );
}
