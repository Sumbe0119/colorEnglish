import type { QpayCheckResponse } from '../subscriptions/qpay.service';

/** Online classes issue one invoice for the entire seat price. */
export function verifiedPayment(check: QpayCheckResponse, amountMnt: number): string | null {
  if (!Number.isSafeInteger(amountMnt) || amountMnt <= 0) return null;
  if (check.paid_amount !== undefined && Number(check.paid_amount) < amountMnt) return null;
  if (check.paid_amount !== undefined && !Number.isFinite(Number(check.paid_amount))) return null;

  for (const row of check.rows ?? []) {
    if (row.payment_status?.toUpperCase() !== 'PAID') continue;
    if (row.payment_currency?.toUpperCase() !== 'MNT') continue;
    const id = String(row.payment_id ?? '').trim();
    if (id && Number(row.payment_amount) === amountMnt) return id;
  }
  return null;
}
