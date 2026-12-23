// frontend/src/components/online/online-enroll-panel.tsx
// Ангид элсэх — QPay invoice үүсгэж QR харуулна, төлөгдтөл автоматаар шалгана.
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CalendarClock, CreditCard, Loader2, Lock, Phone, RefreshCw, UsersRound, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { QpayBankLinks } from '@/components/billing/qpay-bank-links';
import { formatMnt, qrImageSrc } from '@/lib/billing-services';
import { readStoredPayPhone, storePayPhone } from '@/lib/placement-services';
import {
  checkOnlineClassPayment,
  enrollOnlineClass,
  formatDateTime,
  type OnlineClassDetail,
} from '@/lib/online-class-services';
import { getApiErrorMessage } from '@/lib/api-error';
import { toast } from '@/store/toast-store';

const PHONE_RE = /^\d{8}$/;
const POLL_MS = 3000;

type Props = {
  detail: OnlineClassDetail;
  isLoggedIn: boolean;
  onChange: (detail: OnlineClassDetail) => void;
};

export function OnlineEnrollPanel({ detail, isLoggedIn, onChange }: Props) {
  const enrollment = detail.enrollment;
  const [phone, setPhone] = useState(() => enrollment?.payerPhone ?? readStoredPayPhone());
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [checking, setChecking] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const hasPendingInvoice = !!enrollment && enrollment.hasInvoice && enrollment.status === 'PENDING';
  const amount = formatMnt(hasPendingInvoice ? enrollment.amountMnt : detail.priceMnt);

  const stopPoll = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => () => stopPoll(), [stopPoll]);

  const handlePaid = useCallback(
    (d: OnlineClassDetail) => {
      stopPoll();
      setDialogOpen(false);
      toast.success('Төлбөр амжилттай — ангийн өрөөнд тавтай морил!');
      onChange(d);
    },
    [onChange, stopPoll],
  );

  const startPoll = useCallback(() => {
    stopPoll();
    pollRef.current = setInterval(() => {
      void (async () => {
        try {
          const res = await checkOnlineClassPayment(detail.id);
          if (res.enrollment?.status === 'PAID') handlePaid(res);
        } catch {
          // түр зуурын сүлжээний алдааг алгасна
        }
      })();
    }, POLL_MS);
  }, [detail.id, handlePaid, stopPoll]);

  const openDialog = () => {
    setDialogOpen(true);
    startPoll();
  };

  const handlePay = async () => {
    const digits = phone.replace(/\D/g, '');
    if (!PHONE_RE.test(digits)) {
      setPhoneError('8 оронтой утасны дугаараа оруулна уу');
      document.getElementById('online-pay-phone')?.focus();
      return;
    }
    setPhoneError(null);
    setPaying(true);
    try {
      const updated = await enrollOnlineClass(detail.id, digits);
      storePayPhone(digits);
      if (updated.enrollment?.status === 'PAID') {
        handlePaid(updated);
        return;
      }
      onChange(updated);
      openDialog();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'QPay invoice үүсгэхэд алдаа гарлаа'));
    } finally {
      setPaying(false);
    }
  };

  const handleCheckNow = async () => {
    setChecking(true);
    try {
      const res = await checkOnlineClassPayment(detail.id);
      if (res.enrollment?.status === 'PAID') handlePaid(res);
      else {
        onChange(res);
        toast.info('Төлбөр хараахан бүртгэгдээгүй байна');
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Шалгалт амжилтгүй'));
    } finally {
      setChecking(false);
    }
  };

  const closeDialog = useCallback(() => {
    stopPoll();
    setDialogOpen(false);
    setConfirmCloseOpen(false);
  }, [stopPoll]);

  useEffect(() => {
    if (!dialogOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmCloseOpen(true);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [dialogOpen]);

  const qr = qrImageSrc(enrollment?.qrImage);

  // Элсэлт нээлттэй биш үед — төлөөгүй invoice байгаа бол түүнийг төлөх боломжийг үлдээнэ
  const closedMessage =
    detail.enrollState === 'UPCOMING'
      ? `Элсэлт ${formatDateTime(detail.enrollStartsAt)}-д нээгдэнэ.`
      : detail.enrollState === 'CLOSED'
        ? 'Энэ ангийн элсэлт хаагдсан байна.'
        : detail.enrollState === 'FULL'
          ? 'Ангийн суудал дүүрсэн байна.'
          : null;

  return (
    <div className="ce-panel p-6 sm:p-8">
      <h2 className="font-display text-lg font-semibold text-mist-50">Ангид элсэх · {amount}</h2>
      <ul className="mt-3 space-y-1.5 text-sm text-mist-300">
        <li className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-brand" /> Төлбөр төлсний дараа ангийн өрөө нээгдэнэ
        </li>
        {detail.vipDays > 0 && (
          <li className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-brand" /> Хичээл эхлэх өдрөөс {detail.vipDays} хоногийн VIP эрх
          </li>
        )}
        <li className="flex items-center gap-2">
          <UsersRound className="h-4 w-4 text-brand" /> Үлдсэн суудал: {detail.seatsLeft}/{detail.capacity}
        </li>
      </ul>

      {!isLoggedIn ? (
        <div className="mt-6">
          <p className="text-sm text-mist-400">Элсэхийн тулд эхлээд нэвтэрнэ үү.</p>
          <Link href={`/login?next=${encodeURIComponent(`/online/${detail.id}`)}`} className="mt-3 inline-block">
            <Button type="button">Нэвтэрч элсэх</Button>
          </Link>
        </div>
      ) : closedMessage && !hasPendingInvoice ? (
        <p className="mt-6 rounded-xl border border-ink-600 bg-ink-800/70 px-4 py-3 text-sm text-mist-300">{closedMessage}</p>
      ) : (
        <div className="mt-6">
          {!detail.qpayReady && (
            <p className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              QPay тохиргоо дутуу байна — одоогоор төлбөр авах боломжгүй.
            </p>
          )}
          <h3 className="flex items-center gap-2 text-sm font-semibold text-mist-50">
            <Phone className="h-4 w-4 text-brand" /> Утасны дугаар
          </h3>
          <p className="mt-1 text-xs text-mist-400">Төлбөрийг QPay-ээр (QR эсвэл банкны апп) төлнө.</p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="w-full sm:max-w-[220px]">
              <Input
                id="online-pay-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="88112233"
                maxLength={8}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value.replace(/\D/g, '').slice(0, 8));
                  if (phoneError) setPhoneError(null);
                }}
                error={phoneError ?? undefined}
                disabled={hasPendingInvoice}
              />
            </div>
            {hasPendingInvoice ? (
              <div className="flex flex-1 flex-col gap-2 sm:flex-row">
                <Button type="button" className="flex-1 gap-2" onClick={openDialog}>
                  <CreditCard className="h-4 w-4" /> QR харах · {amount}
                </Button>
                <Button type="button" variant="secondary" className="gap-2" isLoading={checking} onClick={() => void handleCheckNow()}>
                  <RefreshCw className="h-4 w-4" /> Төлбөр шалгах
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                className="flex-1 gap-2"
                isLoading={paying}
                disabled={!detail.qpayReady}
                onClick={() => void handlePay()}
              >
                <CreditCard className="h-4 w-4" /> QPay-ээр {amount} төлөх
              </Button>
            )}
          </div>
          {hasPendingInvoice && (
            <p className="mt-2 text-xs text-mist-500">
              Invoice {enrollment.senderInvoiceNo} үүссэн. Төлсөн бол систем автоматаар шалгаж өрөөг нээнэ.
            </p>
          )}
        </div>
      )}

      {dialogOpen && enrollment && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setConfirmCloseOpen(true)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="online-qpay-title"
        >
          <div
            className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-2xl border border-ink-600 bg-ink-900 shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-ink-700 px-5 py-4">
              <div>
                <h2 id="online-qpay-title" className="font-display text-lg font-semibold text-mist-50">
                  QPay төлбөр
                </h2>
                <p className="mt-1 text-xs text-mist-400">
                  {formatMnt(enrollment.amountMnt)} · {detail.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmCloseOpen(true)}
                className="rounded-lg p-1.5 text-mist-400 hover:bg-ink-800 hover:text-mist-50"
                aria-label="Хаах"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
              <div className="flex justify-center">
                {qr ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qr} alt="QPay QR" className="h-52 w-52 rounded-xl border border-ink-600 bg-white p-3 sm:h-56 sm:w-56" />
                ) : (
                  <div className="flex h-52 w-52 items-center justify-center rounded-xl border border-dashed border-ink-600 text-xs text-mist-500">
                    QR байхгүй
                  </div>
                )}
              </div>
              <p className="text-center text-sm text-mist-300">QR уншуулна уу. Утаснаас банкны апп сонгож болно.</p>
              <QpayBankLinks urls={enrollment.urls} />
              {enrollment.shortUrl && (
                <a href={enrollment.shortUrl} target="_blank" rel="noreferrer" className="block text-center text-sm text-brand hover:underline">
                  QPay холбоос нээх →
                </a>
              )}
              <p className="flex items-center justify-center gap-2 text-xs text-mist-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Төлбөрийг автоматаар шалгаж байна…
              </p>
            </div>

            <div className="shrink-0 border-t border-ink-700 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Button type="button" variant="secondary" onClick={() => void handleCheckNow()} isLoading={checking} className="w-full">
                {!checking && <RefreshCw className="h-4 w-4" />}
                Төлбөр шалгах
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmCloseOpen}
        title="Төлбөрийн цонхыг хаах уу?"
        description="Төлбөрөө төлсөн бол хаалгүй хүлээгээрэй — систем автоматаар шалгана. Хаасан ч дараа нь «QR харах» дарж үргэлжлүүлж болно."
        confirmLabel="Хаах"
        cancelLabel="Үргэлжлүүлэх"
        confirmVariant="secondary"
        onConfirm={closeDialog}
        onCancel={() => setConfirmCloseOpen(false)}
      />
    </div>
  );
}
