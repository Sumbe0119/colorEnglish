// frontend/src/app/billing/page.tsx
'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { BillingPanel } from '@/components/billing/billing-panel';

export default function BillingPage() {
  const searchParams = useSearchParams();
  const next = searchParams.get('next');
  const redirectTo = next && next.startsWith('/') ? next : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/profile"
          className="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm text-mist-400 hover:text-brand"
        >
          <ArrowLeft className="h-4 w-4" /> Профайл руу
        </Link>
        <h1 className="ce-heading">Сургалтын багц</h1>
        <p className="mt-2 text-sm text-mist-400">
          Багцаа сонгож QPay-ээр төлөөрэй. VIP эрхийн хугацаа дуусмагц үнэгүй багцад шилжинэ.
        </p>
      </div>

      <BillingPanel compact redirectTo={redirectTo} />
    </div>
  );
}
