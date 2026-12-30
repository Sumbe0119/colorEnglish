// node -r ts-node/register/transpile-only --test online-payment.test.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { verifiedPayment } = require('./src/online-classes/verified-payment.ts');
const { OnlineClassesService } = require('./src/online-classes/online-classes.service.ts');
const paid = { payment_id: 'payment1', payment_status: 'PAID', payment_amount: '100.00', payment_currency: 'MNT' };
const valid = { count: 1, paid_amount: 100, rows: [paid] };

test('match a paid MNT row to the full seat price', () => {
  assert.equal(verifiedPayment(valid, 100), 'payment1');
  assert.equal(verifiedPayment({ count: 1 }, 100), null);
  assert.equal(verifiedPayment({ ...valid, paid_amount: 50 }, 100), null);
  for (const change of [{ payment_status: 'PENDING' }, { payment_status: 'FAILED' },
    { payment_amount: '50' }, { payment_currency: 'USD' }, { payment_id: '' }]) {
    assert.equal(verifiedPayment({ ...valid, rows: [{ ...paid, ...change }] }, 100), null);
  }
});

test('payment verification cannot activate a replacement invoice', async () => {
  let invoice = 'one';
  let activated = 0;
  const row = () => ({ id: 'seat', qpayInvoiceId: invoice, amountMnt: 100, paymentStatus: 'PENDING' });
  const model = {
    findUnique: async () => row(),
    findUniqueOrThrow: async () => row(),
    updateMany: async ({ where }) => {
      if (where.qpayInvoiceId === invoice) activated++;
      return { count: activated };
    },
  };
  const service = new OnlineClassesService({ onlineClassEnrollment: model });
  service.qpay = { checkInvoice: async () => { invoice = 'two'; return valid; } };
  service.grantVip = async () => {};
  const result = await service.checkAndActivate('seat', 'USER_CHECK');
  assert.equal(result.activated, false);
  assert.equal(activated, 0);
});

test('pending stays locked, then paid opens once and a replay does not charge or grant twice', async () => {
  const row = { id: 'enrollment', qpayInvoiceId: 'invoice', amountMnt: 100, paymentStatus: 'PENDING' };
  let paidUpdates = 0;
  let grants = 0;
  let checks = 0;
  const model = {
    findUnique: async () => ({ ...row }),
    findUniqueOrThrow: async () => ({ ...row }),
    update: async ({ data }) => Object.assign(row, data),
    updateMany: async ({ where, data }) => {
      assert.equal(where.qpayInvoiceId, row.qpayInvoiceId);
      assert.equal(where.paymentStatus.not, 'PAID');
      Object.assign(row, data);
      paidUpdates++;
      return { count: 1 };
    },
  };
  const service = new OnlineClassesService({ onlineClassEnrollment: model });
  service.qpay = { checkInvoice: async () => ++checks === 1 ? { count: 1, rows: [] } : valid };
  service.grantVip = async () => { grants++; };
  assert.equal((await service.checkAndActivate(row.id, 'USER_CHECK')).activated, false);
  assert.equal(row.paymentStatus, 'PENDING');
  assert.equal((await service.checkAndActivate(row.id, 'USER_CHECK')).activated, true);
  assert.equal(row.qpayPaymentId, 'payment1');
  assert.equal((await service.checkAndActivate(row.id, 'USER_CHECK')).alreadyPaid, true);
  assert.deepEqual([checks, paidUpdates, grants], [2, 1, 1]);
});
