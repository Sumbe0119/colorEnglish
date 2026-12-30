// frontend/src/components/online/online-enroll-panel.tsx
// Ангид элсэх — QPay invoice үүсгэж QR харуулна, төлөгдтөл автоматаар шалгана.
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CalendarClock, CreditCard, Loader2, Lock, Phone, RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { QpayBankLinks } from '@/components/billing/qpay-bank-links';
import { formatMnt, qrImageSrc } from '@/lib/billing-services';
import { readStoredPayPhone, storePayPhone } from '@/lib/placement-services';
import {
  checkOnlineClassPayment,
  enrollOnlineClass,

  type OnlineClassDetail,
} from '@/lib/online-class-services';
import { getApiErrorMessage } from '@/lib/api-error';
import { classTime } from './class-info';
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
  const checkingRef = useRef(false);
  const payingRef = useRef(false);
  const active = useRef(true);
  const [notice, setNotice] = useState('');
  const hasPendingInvoice = !!enrollment && enrollment.hasInvoice && enrollment.status === 'PENDING';
  const amount = formatMnt(hasPendingInvoice ? enrollment.amountMnt : detail.priceMnt);

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  const closeDialog = useCallback(() => {
    setDialogOpen(false);
    setConfirmCloseOpen(false);
  }, []);

  const handlePaid = useCallback((result: OnlineClassDetail) => {
    closeDialog();
    onChange(result);
    toast.success('Төлбөр баталгаажлаа. Ангийн өрөөнд тавтай морил!');
  }, [onChange, closeDialog]);

  const check = useCallback(async (manual = false) => {
    if (checkingRef.current || !hasPendingInvoice || !isLoggedIn) return;
    checkingRef.current = true;
    if (manual) setChecking(true);
    try {
      const res = await checkOnlineClassPayment(detail.id);
      if (!active.current) return;
      if (res.enrollment?.status === 'PAID') {
        handlePaid(res);
      } else if (res.enrollment?.status !== 'PENDING' || !res.enrollment.hasInvoice) {
        closeDialog();
        onChange(res);
        setNotice('Нэхэмжлэл хүчингүй болсон байна. Шинээр нэхэмжлэл үүсгэнэ үү.');
      } else if (manual) {
        toast.info('Төлбөр хараахан баталгаажаагүй байна.');
      }
    } catch (err) {
      if (manual && active.current) toast.error(getApiErrorMessage(err, 'Төлбөр шалгаж чадсангүй'));
    } finally {
      checkingRef.current = false;
      if (active.current) setChecking(false);
    }
  }, [detail.id, handlePaid, hasPendingInvoice, isLoggedIn, onChange, closeDialog]);

  useEffect(() => {
    if (!hasPendingInvoice || !isLoggedIn) return;
    const verify = () => { if (!document.hidden) void check(); };
    const timer = window.setInterval(verify, dialogOpen ? POLL_MS : 15000);
    document.addEventListener('visibilitychange', verify);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', verify);
    };
  }, [check, dialogOpen, hasPendingInvoice, isLoggedIn]);

  const openDialog = () => { setNotice(''); setDialogOpen(true); };

  const handlePay = async () => {
    if (payingRef.current || hasPendingInvoice || !isLoggedIn || !detail.qpayReady || detail.enrollState !== 'OPEN') return;
    const digits = phone.replace(/[\s-]/g, '').replace(/^\+976/, '');
    if (!PHONE_RE.test(digits)) {
      setPhoneError('8 оронтой утасны дугаараа оруулна уу');
      document.getElementById('online-pay-phone')?.focus();
      return;
    }
    payingRef.current = true;
    setPhoneError(null);
    setNotice('');
    setPaying(true);
    try {
      const updated = await enrollOnlineClass(detail.id, digits);
      if (!active.current) return;
      storePayPhone(digits);
      if (updated.enrollment?.status === 'PAID') {
        handlePaid(updated);
        return;
      }
      onChange(updated);
      if (updated.enrollment?.status === 'PENDING' && updated.enrollment.hasInvoice) openDialog();
      else setNotice('Нэхэмжлэл үүссэнгүй. Дахин оролдоно уу.');
    } catch (err) {
      if (active.current) setNotice(getApiErrorMessage(err, 'QPay нэхэмжлэл үүсгэж чадсангүй'));
    } finally {
      payingRef.current = false;
      if (active.current) setPaying(false);
    }
  };

  useEffect(() => {
    if (!dialogOpen) return;
    const modal = document.getElementById('online-qpay-modal');
    const previous = document.activeElement;
    modal?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (document.getElementById('confirm-dialog-title')) return;
      if (e.key === 'Escape') setConfirmCloseOpen(true);
      if (e.key !== 'Tab' || !modal) return;
      const controls = modal.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]');
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === modal)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, [dialogOpen]);

  const qr = qrImageSrc(enrollment?.qrImage);

  // Элсэлт нээлттэй биш үед — төлөөгүй invoice байгаа бол түүнийг төлөх боломжийг үлдээнэ
  const closedMessage =
    detail.enrollState === 'UPCOMING'
      ? `Элсэлт ${classTime(detail.enrollStartsAt)}-д нээгдэнэ.`
      : detail.enrollState === 'CLOSED'
        ? 'Энэ ангийн элсэлт хаагдсан байна.'
        : detail.enrollState === 'FULL'
          ? 'Ангийн суудал дүүрсэн байна.'
          : null;

  return (
    <div className="ce-panel min-w-0 p-4 sm:p-6">
      <h2 className="font-display text-lg font-semibold text-mist-50">Ангид элсэх</h2>
      <p className="mt-2 text-3xl font-extrabold text-brand">{amount}</p>
      {notice && <p role="alert" className="mt-3 text-sm text-danger">{notice}</p>}
      <ul className="mt-4 space-y-3 text-sm leading-6 text-mist-300 [&_svg]:shrink-0">
        <li className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-brand" /> Төлбөр төлсний дараа ангийн өрөө нээгдэнэ
        </li>
        {detail.vipDays > 0 && (
          <li className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-brand" /> Хичээл эхлэх өдрөөс {detail.vipDays} хоногийн VIP эрх
          </li>
        )}
      </ul>

      {closedMessage && !hasPendingInvoice ? (
        <p className="mt-5 rounded-xl bg-ink-800 p-3 text-sm text-mist-200">{closedMessage}</p>
      ) : !isLoggedIn ? (
        <div className="mt-6">
          <p className="text-sm text-mist-400">Элсэхийн тулд эхлээд нэвтэрнэ үү.</p>
          <Link href={`/login?next=${encodeURIComponent(`/online/${detail.id}`)}`} className="mt-3 flex min-h-12 items-center justify-center rounded-xl bg-brand font-bold text-white">
            Нэвтэрч элсэх
          </Link>
        </div>
      ) : (
        <div className="mt-6">
          {!detail.qpayReady && !hasPendingInvoice && (
            <p className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-mist-100">
              Одоогоор QPay төлбөр авах боломжгүй байна.
            </p>
          )}
          <h3 className="flex items-center gap-2 text-sm font-semibold text-mist-50">
            <Phone className="h-4 w-4 text-brand" /> Утасны дугаар
          </h3>
          <p className="mt-1 text-xs text-mist-400">Төлбөрийг QPay-ээр (QR эсвэл банкны апп) төлнө.</p>
          <div className="mt-3 flex flex-col gap-3">
            <div className="w-full">
              <Input
                id="online-pay-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="88112233"
                aria-label="Утасны дугаар"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (phoneError) setPhoneError(null);
                }}
                error={phoneError ?? undefined}
                disabled={hasPendingInvoice || paying}
              />
            </div>
            {hasPendingInvoice ? (
              <div className="flex flex-wrap gap-2 [&_button]:min-h-11 [&_button]:w-full">
                <Button type="button" className="min-h-12 w-full gap-2" onClick={openDialog}>
                  <CreditCard className="h-4 w-4" /> QR харах · {amount}
                </Button>
                <Button type="button" variant="secondary" className="gap-2" isLoading={checking} onClick={() => void check(true)}>
                  <RefreshCw className="h-4 w-4" /> Төлбөр шалгах
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                className="min-h-12 w-full gap-2"
                isLoading={paying}
                disabled={!detail.qpayReady}
                onClick={() => void handlePay()}
              >
                <CreditCard className="h-4 w-4" /> QPay-ээр {amount} төлөх
              </Button>
            )}
          </div>
          {hasPendingInvoice && (
            <p className="mt-2 text-xs text-mist-400">
              Нэхэмжлэл үүссэн. Төлсөн бол систем автоматаар шалгаж өрөөг нээнэ.
            </p>
          )}
        </div>
      )}

      {dialogOpen && enrollment && (
        <div
          className="fixed inset-0 z-[150] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setConfirmCloseOpen(true)}
          id="online-qpay-modal"
          tabIndex={-1}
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
                    QR код ирсэнгүй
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
              <Button type="button" variant="secondary" onClick={() => void check(true)} isLoading={checking} className="w-full">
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
        description="Энэ хуудсанд төлбөрийг үргэлжлүүлэн шалгана. «QR харах» товчоор цонхыг дахин нээж болно."
        confirmLabel="Хаах"
        cancelLabel="Үргэлжлүүлэх"
        confirmVariant="secondary"
        onConfirm={closeDialog}
        onCancel={() => setConfirmCloseOpen(false)}
      />
    </div>
  );
}
