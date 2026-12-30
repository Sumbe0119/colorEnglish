// frontend/src/lib/online-class-services.ts
// Online анги — QPay-ээр төлсөн сурагч ангийн өрөөнд орж мэдээлэл харна;
// хичээл эхлэх өдрөөс VIP эрх автоматаар нээгдэнэ.
import { api } from '@/lib/api';
import type { QpayBankUrl } from '@/lib/billing-services';

export type OnlinePaymentStatus = 'PENDING' | 'PAID' | 'CANCELED' | 'EXPIRED' | 'FAILED';
export type OnlineEnrollState = 'UPCOMING' | 'OPEN' | 'FULL' | 'CLOSED';

export type OnlineClassSummary = {
  id: string;
  title: string;
  description: string | null;
  teacherName: string | null;
  coverUrl: string | null;
  scheduleText: string | null;
  priceMnt: number;
  capacity: number;
  enrolledCount: number;
  seatsLeft: number;
  enrollStartsAt: string;
  enrollEndsAt: string;
  classStartsAt: string;
  vipDays: number;
  enrollState: OnlineEnrollState;
};

export type OnlineClassListItem = OnlineClassSummary & { myStatus: OnlinePaymentStatus | null };

export type OnlineEnrollment = {
  status: OnlinePaymentStatus;
  amountMnt: number;
  hasInvoice: boolean;
  senderInvoiceNo: string | null;
  payerPhone: string | null;
  paidAt: string | null;
  qrImage: string | null;
  qrText: string | null;
  shortUrl: string | null;
  urls: QpayBankUrl[];
  vipGrantedAt: string | null;
  vipEndsAt: string | null;
};

export type OnlineClassPost = {
  id: string;
  title: string | null;
  body: string;
  linkUrl: string | null;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
  authorName: string | null;
};

export type OnlineClassRoom = {
  meetingUrl: string | null;
  posts: OnlineClassPost[];
};

export type OnlineClassDetail = OnlineClassSummary & {
  qpayReady: boolean;
  enrollment: OnlineEnrollment | null;
  /** Төлсөн (эсвэл staff) үед л ирнэ */
  room: OnlineClassRoom | null;
  staffAccess: boolean;
};

export type MyOnlineClass = {
  id: string;
  title: string;
  classStartsAt: string;
  scheduleText: string | null;
  paidAt: string | null;
  vipEndsAt: string | null;
};

export async function fetchOnlineClasses() {
  const { data } = await api.get<OnlineClassListItem[]>('/online-classes');
  return data;
}

export async function fetchMyOnlineClasses() {
  const { data } = await api.get<MyOnlineClass[]>('/online-classes/mine');
  return data;
}

export async function fetchOnlineClass(id: string) {
  const { data } = await api.get<OnlineClassDetail>(`/online-classes/${id}`);
  return data;
}

export async function enrollOnlineClass(id: string, phone: string) {
  const { data } = await api.post<OnlineClassDetail>(`/online-classes/${id}/enroll`, { phone });
  return data;
}

export async function checkOnlineClassPayment(id: string) {
  const { data } = await api.post<OnlineClassDetail & { activated: boolean }>(`/online-classes/${id}/check`);
  return data;
}

// ───────────── Админ ─────────────

export type AdminOnlineClass = OnlineClassSummary & {
  meetingUrl: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  revenueMnt: number;
  postCount: number;
};

export type AdminOnlineEnrollment = {
  id: string;
  status: OnlinePaymentStatus;
  amountMnt: number;
  senderInvoiceNo: string | null;
  qpayInvoiceId: string | null;
  payerPhone: string | null;
  invoiceCreatedAt: string | null;
  paidAt: string | null;
  activationSource: string | null;
  adminNote: string | null;
  vipGrantedAt: string | null;
  vipEndsAt: string | null;
  createdAt: string;
  user: { id: string; email: string; phone: string | null; displayName: string };
};

export type AdminOnlineClassDetail = OnlineClassSummary & {
  meetingUrl: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  qpayReady: boolean;
  room: OnlineClassRoom;
  enrollments: AdminOnlineEnrollment[];
};

export type OnlineClassInput = {
  title: string;
  description: string | null;
  teacherName: string | null;
  coverUrl: string | null;
  scheduleText: string | null;
  priceMnt: number;
  capacity: number;
  enrollStartsAt: string;
  enrollEndsAt: string;
  classStartsAt: string;
  vipDays: number;
  meetingUrl: string | null;
  isPublished: boolean;
};

export type OnlineClassPostInput = {
  title: string | null;
  body: string;
  linkUrl: string | null;
  isPinned: boolean;
};

export async function adminListOnlineClasses() {
  const { data } = await api.get<AdminOnlineClass[]>('/online-classes/admin/classes');
  return data;
}

export async function adminGetOnlineClass(id: string) {
  const { data } = await api.get<AdminOnlineClassDetail>(`/online-classes/admin/classes/${id}`);
  return data;
}

export async function adminUploadOnlineCover(file: File) {
  const form = new FormData();
  form.append('file', file);
  // Content-Type-ийг axios multipart boundary-тай нь өөрөө тавина
  const { data } = await api.post<{ url: string }>('/online-classes/admin/upload-cover', form);
  return data.url;
}

export async function adminCreateOnlineClass(input: OnlineClassInput) {
  const { data } = await api.post<AdminOnlineClassDetail>('/online-classes/admin/classes', input);
  return data;
}

export async function adminUpdateOnlineClass(id: string, input: Partial<OnlineClassInput>) {
  const { data } = await api.put<AdminOnlineClassDetail>(`/online-classes/admin/classes/${id}`, input);
  return data;
}

export async function adminDeleteOnlineClass(id: string) {
  await api.delete(`/online-classes/admin/classes/${id}`);
}

export async function adminCreateOnlinePost(classId: string, input: OnlineClassPostInput) {
  const { data } = await api.post<OnlineClassPost>(`/online-classes/admin/classes/${classId}/posts`, input);
  return data;
}

export async function adminUpdateOnlinePost(classId: string, postId: string, input: OnlineClassPostInput) {
  const { data } = await api.put<OnlineClassPost>(`/online-classes/admin/classes/${classId}/posts/${postId}`, input);
  return data;
}

export async function adminDeleteOnlinePost(classId: string, postId: string) {
  await api.delete(`/online-classes/admin/classes/${classId}/posts/${postId}`);
}

export async function adminRecheckOnlineEnrollment(enrollmentId: string) {
  const { data } = await api.post<{ status: OnlinePaymentStatus; activated: boolean; alreadyPaid: boolean }>(
    `/online-classes/admin/enrollments/${enrollmentId}/recheck`,
  );
  return data;
}

export async function adminConfirmOnlineEnrollment(enrollmentId: string, note?: string) {
  const { data } = await api.post<{ status: OnlinePaymentStatus; activated: boolean; alreadyPaid: boolean }>(
    `/online-classes/admin/enrollments/${enrollmentId}/confirm`,
    { note },
  );
  return data;
}

// ───────────── Туслах ─────────────

const DATE_FMT = new Intl.DateTimeFormat('mn-MN', { year: 'numeric', month: '2-digit', day: '2-digit' });
const DATETIME_FMT = new Intl.DateTimeFormat('mn-MN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function formatDate(iso: string | null | undefined) {
  return iso ? DATE_FMT.format(new Date(iso)) : '—';
}

export function formatDateTime(iso: string | null | undefined) {
  return iso ? DATETIME_FMT.format(new Date(iso)) : '—';
}

/** ISO → "YYYY-MM-DDTHH:mm" утга (хэрэглэгчийн цагийн бүсээр) */
export function toLocalInput(iso: string | null | undefined) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "YYYY-MM-DDTHH:mm" (локал) утга → ISO. 24:00 нь дараагийн өдрийн 00:00 болно. */
export function fromLocalInput(value: string) {
  const endOfDay = value.endsWith('T24:00');
  const d = new Date(endOfDay ? value.replace('T24:00', 'T00:00') : value);
  if (endOfDay) d.setDate(d.getDate() + 1);
  return d.toISOString();
}

export const ENROLL_STATE_LABELS: Record<OnlineEnrollState, string> = {
  UPCOMING: 'Элсэлт удахгүй',
  OPEN: 'Элсэлт нээлттэй',
  FULL: 'Суудал дүүрсэн',
  CLOSED: 'Элсэлт хаагдсан',
};

export const PAYMENT_STATUS_LABELS: Record<OnlinePaymentStatus, string> = {
  PENDING: 'Төлбөр хүлээгдэж буй',
  PAID: 'Төлсөн',
  CANCELED: 'Цуцалсан',
  EXPIRED: 'Хугацаа дууссан',
  FAILED: 'Амжилтгүй',
};
