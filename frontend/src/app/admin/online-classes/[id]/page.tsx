// frontend/src/app/admin/online-classes/[id]/page.tsx
// Админ: нэг online анги — тохиргоо, ангийн өрөөний мэдээлэл оруулах, сурагчид/төлбөр
'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Crown, ExternalLink, Eye, Megaphone, Pencil, Pin, RefreshCw, Trash2, UsersRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { FormField, textareaClass } from '@/components/admin/admin-form-fields';
import { OnlineClassFormDialog } from '@/components/admin/online-class-form-dialog';
import {
  adminConfirmOnlineEnrollment,
  adminCreateOnlinePost,
  adminDeleteOnlineClass,
  adminDeleteOnlinePost,
  adminGetOnlineClass,
  adminRecheckOnlineEnrollment,
  adminUpdateOnlinePost,
  ENROLL_STATE_LABELS,
  formatDate,
  formatDateTime,
  PAYMENT_STATUS_LABELS,
  type AdminOnlineClassDetail,
  type AdminOnlineEnrollment,
  type OnlineClassPost,
} from '@/lib/online-class-services';
import { formatMnt } from '@/lib/billing-services';
import { getApiErrorMessage } from '@/lib/api-error';
import { toast } from '@/store/toast-store';

type PostForm = { title: string; body: string; linkUrl: string; isPinned: boolean };
const emptyPost = (): PostForm => ({ title: '', body: '', linkUrl: '', isPinned: false });

const STATUS_CLASS: Record<AdminOnlineEnrollment['status'], string> = {
  PAID: 'bg-emerald-500/15 text-emerald-300',
  PENDING: 'bg-sky-500/15 text-sky-300',
  EXPIRED: 'bg-ink-700 text-mist-400',
  FAILED: 'bg-danger/15 text-danger',
  CANCELED: 'bg-ink-700 text-mist-400',
};

export default function AdminOnlineClassPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === 'string' ? params.id : '';
  const router = useRouter();
  const [detail, setDetail] = useState<AdminOnlineClassDetail | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [postForm, setPostForm] = useState<PostForm>(emptyPost);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [savingPost, setSavingPost] = useState(false);
  const [deletePost, setDeletePost] = useState<OnlineClassPost | null>(null);

  const [showUnpaid, setShowUnpaid] = useState(false);
  const [busyEnrollment, setBusyEnrollment] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<AdminOnlineEnrollment | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setDetail(await adminGetOnlineClass(id));
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Анги ачаалж чадсангүй'));
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const closeEdit = useCallback(() => setEditOpen(false), []);

  if (!detail) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      </div>
    );
  }

  const paid = detail.enrollments.filter((e) => e.status === 'PAID');
  const unpaid = detail.enrollments.filter((e) => e.status !== 'PAID');

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await adminDeleteOnlineClass(detail.id);
      toast.success('Анги устгалаа');
      router.push('/admin/online-classes');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Устгахад алдаа гарлаа'));
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  const submitPost = async (e: FormEvent) => {
    e.preventDefault();
    if (!postForm.body.trim()) return;
    setSavingPost(true);
    try {
      const input = {
        title: postForm.title.trim() || null,
        body: postForm.body.trim(),
        linkUrl: postForm.linkUrl.trim() || null,
        isPinned: postForm.isPinned,
      };
      if (editingPostId) {
        await adminUpdateOnlinePost(detail.id, editingPostId, input);
        toast.success('Мэдээлэл шинэчиллээ');
      } else {
        await adminCreateOnlinePost(detail.id, input);
        toast.success('Мэдээлэл нийтэллээ');
      }
      setPostForm(emptyPost());
      setEditingPostId(null);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Хадгалахад алдаа гарлаа'));
    } finally {
      setSavingPost(false);
    }
  };

  const startEditPost = (p: OnlineClassPost) => {
    setEditingPostId(p.id);
    setPostForm({ title: p.title ?? '', body: p.body, linkUrl: p.linkUrl ?? '', isPinned: p.isPinned });
    document.getElementById('online-post-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleDeletePost = async () => {
    if (!deletePost) return;
    try {
      await adminDeleteOnlinePost(detail.id, deletePost.id);
      toast.success('Мэдээлэл устгалаа');
      if (editingPostId === deletePost.id) {
        setEditingPostId(null);
        setPostForm(emptyPost());
      }
      setDeletePost(null);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Устгахад алдаа гарлаа'));
    }
  };

  const recheck = async (e: AdminOnlineEnrollment) => {
    setBusyEnrollment(e.id);
    try {
      const res = await adminRecheckOnlineEnrollment(e.id);
      if (res.activated) toast.success('Төлбөр баталгаажлаа');
      else toast.info(res.alreadyPaid ? 'Аль хэдийн төлсөн' : 'QPay дээр төлбөр бүртгэгдээгүй байна');
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Шалгалт амжилтгүй'));
    } finally {
      setBusyEnrollment(null);
    }
  };

  const confirmManual = async () => {
    if (!confirmTarget) return;
    setBusyEnrollment(confirmTarget.id);
    try {
      await adminConfirmOnlineEnrollment(confirmTarget.id, 'Админ гараар баталгаажуулсан');
      toast.success('Төлсөн болголоо — сурагч өрөөнд орно');
      setConfirmTarget(null);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Баталгаажуулахад алдаа гарлаа'));
    } finally {
      setBusyEnrollment(null);
    }
  };

  const rows = showUnpaid ? unpaid : paid;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <Link href="/admin/online-classes" className="text-sm text-mist-400 hover:text-mist-50">
          ← Online ангиуд
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  detail.isPublished ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-200'
                }`}
              >
                {detail.isPublished ? 'Нийтэлсэн' : 'Ноорог'}
              </span>
              <span className="rounded-full bg-ink-800 px-2.5 py-0.5 text-[11px] text-mist-300">
                {ENROLL_STATE_LABELS[detail.enrollState]}
              </span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-semibold text-mist-50">{detail.title}</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/online/${detail.id}`} target="_blank">
              <Button type="button" variant="secondary" className="py-2">
                <Eye className="h-4 w-4" /> Сурагчийн харагдац
              </Button>
            </Link>
            <Button type="button" variant="secondary" className="py-2" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" /> Засах
            </Button>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-danger/30 px-3 py-2 text-xs text-danger hover:bg-danger/10"
              aria-label="Устгах"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Тохиргооны товч */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Төлбөр" value={formatMnt(detail.priceMnt)} />
        <Stat label="Төлсөн сурагч" value={`${detail.enrolledCount}/${detail.capacity}`} />
        <Stat label="Орлого" value={formatMnt(paid.reduce((s, e) => s + e.amountMnt, 0))} />
        <Stat label="VIP" value={detail.vipDays > 0 ? `${detail.vipDays} хоног` : 'Олгохгүй'} />
      </div>
      <div className="rounded-2xl border border-ink-700 bg-ink-900 p-5 text-sm text-mist-300">
        <div className="grid gap-2 sm:grid-cols-2">
          <p>Элсэлт: {formatDateTime(detail.enrollStartsAt)} – {formatDateTime(detail.enrollEndsAt)}</p>
          <p>Хичээл эхлэх: {formatDateTime(detail.classStartsAt)}</p>
          {detail.teacherName && <p>Багш: {detail.teacherName}</p>}
          {detail.scheduleText && <p>Хуваарь: {detail.scheduleText}</p>}
          <p className="truncate sm:col-span-2">
            Хичээлийн холбоос:{' '}
            {detail.meetingUrl ? (
              <a href={detail.meetingUrl} target="_blank" rel="noreferrer" className="text-brand hover:underline">
                {detail.meetingUrl}
              </a>
            ) : (
              <span className="text-mist-500">оруулаагүй</span>
            )}
          </p>
        </div>
        {!detail.qpayReady && (
          <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            QPay тохиргоо дутуу — сурагчид төлбөр төлөх боломжгүй.
          </p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Ангийн өрөөний мэдээлэл */}
        <section className="space-y-4 lg:col-span-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-mist-50">
            <Megaphone className="h-5 w-5 text-brand" /> Ангийн өрөөний мэдээлэл
          </h2>
          <form id="online-post-form" onSubmit={submitPost} className="space-y-3 rounded-2xl border border-ink-700 bg-ink-900 p-5">
            <Input
              label="Гарчиг (заавал биш)"
              value={postForm.title}
              onChange={(e) => setPostForm((f) => ({ ...f, title: e.target.value }))}
            />
            <FormField label="Агуулга" required>
              <textarea
                className={textareaClass}
                rows={5}
                value={postForm.body}
                onChange={(e) => setPostForm((f) => ({ ...f, body: e.target.value }))}
                placeholder="Хичээлийн мэдээлэл, даалгавар, материал…"
                required
              />
            </FormField>
            <Input
              label="Холбоос (заавал биш)"
              value={postForm.linkUrl}
              onChange={(e) => setPostForm((f) => ({ ...f, linkUrl: e.target.value }))}
              placeholder="https://…"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm text-mist-300">
                <input
                  type="checkbox"
                  checked={postForm.isPinned}
                  onChange={(e) => setPostForm((f) => ({ ...f, isPinned: e.target.checked }))}
                />
                Дээр тогтоох
              </label>
              <div className="flex gap-2">
                {editingPostId && (
                  <Button
                    type="button"
                    variant="secondary"
                    className="py-2"
                    onClick={() => {
                      setEditingPostId(null);
                      setPostForm(emptyPost());
                    }}
                  >
                    Болих
                  </Button>
                )}
                <Button type="submit" className="py-2" isLoading={savingPost}>
                  {editingPostId ? 'Хадгалах' : 'Нийтлэх'}
                </Button>
              </div>
            </div>
          </form>

          {detail.room.posts.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-ink-600 px-4 py-8 text-center text-sm text-mist-400">
              Мэдээлэл оруулаагүй байна.
            </p>
          ) : (
            <ul className="space-y-3">
              {detail.room.posts.map((p) => (
                <li
                  key={p.id}
                  className={`rounded-2xl border p-4 ${p.isPinned ? 'border-brand/40 bg-brand/5' : 'border-ink-700 bg-ink-900'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 font-semibold text-mist-50">
                        {p.isPinned && <Pin className="h-3.5 w-3.5 text-brand" />}
                        {p.title || <span className="font-normal text-mist-400">(гарчиггүй)</span>}
                      </p>
                      <p className="text-xs text-mist-500">
                        {formatDateTime(p.createdAt)}
                        {p.authorName && <> · {p.authorName}</>}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => startEditPost(p)}
                        className="rounded-lg p-1.5 text-mist-400 hover:bg-ink-800 hover:text-mist-50"
                        aria-label="Засах"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletePost(p)}
                        className="rounded-lg p-1.5 text-danger/80 hover:bg-danger/10 hover:text-danger"
                        aria-label="Устгах"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-mist-200">{p.body}</p>
                  {p.linkUrl && (
                    <a
                      href={p.linkUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 text-sm text-brand hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> {p.linkUrl}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Сурагчид */}
        <section className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-mist-50">
              <UsersRound className="h-5 w-5 text-brand" /> Сурагчид
            </h2>
            <div className="flex rounded-xl border border-ink-700 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setShowUnpaid(false)}
                className={`rounded-lg px-3 py-1.5 ${!showUnpaid ? 'bg-brand/20 text-brand' : 'text-mist-400'}`}
              >
                Төлсөн ({paid.length})
              </button>
              <button
                type="button"
                onClick={() => setShowUnpaid(true)}
                className={`rounded-lg px-3 py-1.5 ${showUnpaid ? 'bg-brand/20 text-brand' : 'text-mist-400'}`}
              >
                Бусад ({unpaid.length})
              </button>
            </div>
          </div>

          {rows.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-ink-600 px-4 py-8 text-center text-sm text-mist-400">
              {showUnpaid ? 'Төлөөгүй хүсэлт алга.' : 'Төлсөн сурагч алга.'}
            </p>
          ) : (
            <ul className="space-y-2">
              {rows.map((e) => (
                <li key={e.id} className="rounded-2xl border border-ink-700 bg-ink-900 p-4 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-mist-50">{e.user.displayName}</p>
                      <p className="truncate text-xs text-mist-400">
                        {e.user.email}
                        {(e.payerPhone || e.user.phone) && <> · {e.payerPhone || e.user.phone}</>}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_CLASS[e.status]}`}>
                      {PAYMENT_STATUS_LABELS[e.status]}
                    </span>
                  </div>
                  <div className="mt-2 space-y-0.5 text-xs text-mist-400">
                    <p>
                      {formatMnt(e.amountMnt)} · {e.senderInvoiceNo ?? '—'}
                    </p>
                    {e.paidAt && <p>Төлсөн: {formatDateTime(e.paidAt)}{e.activationSource && <> · {e.activationSource}</>}</p>}
                    {e.status === 'PAID' && (
                      <p className="flex items-center gap-1">
                        <Crown className="h-3 w-3 text-amber-300" />
                        {e.vipGrantedAt
                          ? `VIP олгосон${e.vipEndsAt ? ` — ${formatDate(e.vipEndsAt)} хүртэл` : ''}`
                          : 'VIP хичээл эхлэхэд олгогдоно'}
                      </p>
                    )}
                    {e.adminNote && <p>Тэмдэглэл: {e.adminNote}</p>}
                  </div>
                  {e.status !== 'PAID' && (
                    <div className="mt-3 flex gap-2">
                      {e.qpayInvoiceId && (
                        <Button
                          type="button"
                          variant="secondary"
                          className="flex-1 py-1.5 text-xs"
                          isLoading={busyEnrollment === e.id}
                          onClick={() => void recheck(e)}
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> QPay шалгах
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="secondary"
                        className="flex-1 py-1.5 text-xs"
                        disabled={busyEnrollment === e.id}
                        onClick={() => setConfirmTarget(e)}
                      >
                        Гараар баталгаажуулах
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <OnlineClassFormDialog
        open={editOpen}
        editing={detail}
        onClose={closeEdit}
        onSaved={(saved) => {
          setDetail(saved);
          setEditOpen(false);
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Анги устгах уу?"
        description="Төлсөн сурагчтай ангийг устгах боломжгүй — тэр тохиолдолд «Нийтлэх»-ийг болиулж нууна уу."
        confirmLabel="Устгах"
        cancelLabel="Болих"
        isLoading={deleting}
        onConfirm={handleDelete}
        onCancel={() => !deleting && setDeleteOpen(false)}
      />

      <ConfirmDialog
        open={!!deletePost}
        title="Мэдээлэл устгах уу?"
        description={deletePost?.title ?? deletePost?.body.slice(0, 80)}
        confirmLabel="Устгах"
        cancelLabel="Болих"
        onConfirm={handleDeletePost}
        onCancel={() => setDeletePost(null)}
      />

      <ConfirmDialog
        open={!!confirmTarget}
        title="Төлбөрийг гараар баталгаажуулах уу?"
        description={
          confirmTarget
            ? `${confirmTarget.user.displayName} (${confirmTarget.user.email}) — банкны хуулгаар ${formatMnt(confirmTarget.amountMnt)} орсныг шалгасан бол баталгаажуулна. Сурагч өрөөнд орж, VIP эрх авна.`
            : undefined
        }
        confirmLabel="Баталгаажуулах"
        cancelLabel="Болих"
        isLoading={!!confirmTarget && busyEnrollment === confirmTarget.id}
        onConfirm={confirmManual}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-ink-700 bg-ink-900 p-4">
      <p className="text-xs text-mist-400">{label}</p>
      <p className="mt-1 font-display text-xl font-semibold text-mist-50">{value}</p>
    </div>
  );
}
