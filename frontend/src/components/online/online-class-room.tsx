// frontend/src/components/online/online-class-room.tsx
// Ангийн өрөө — зөвхөн төлсөн сурагч (эсвэл админ) харна: хичээлийн холбоос + админы оруулсан мэдээлэл.
'use client';

import { Crown, ExternalLink, Megaphone, Pin, Video } from 'lucide-react';
import { classTime } from './class-info';
import { formatDate, type OnlineClassDetail } from '@/lib/online-class-services';

export function OnlineClassRoom({ detail }: { detail: OnlineClassDetail }) {
  const room = detail.room;
  if (!room) return null;
  const enrollment = detail.enrollment;
  const classStarted = new Date(detail.classStartsAt).getTime() <= Date.now();

  return (
    <div className="space-y-5">
      <div id="online-room" tabIndex={-1} className="ce-panel min-w-0 scroll-mt-24 break-words p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-success">Ангийн өрөө</p>
            <h2 className="mt-1 font-display text-xl font-semibold text-mist-50">
              {detail.staffAccess && enrollment?.status !== 'PAID' ? 'Админ харагдац' : detail.title}
            </h2>
            <p className="mt-1 text-sm text-mist-400">
              Хичээл эхлэх өдөр · <span className="text-mist-200">{classTime(detail.classStartsAt)}</span>
              {detail.scheduleText && <> · {detail.scheduleText}</>}
            </p>
          </div>
          {room.meetingUrl ? (
            <a
              href={room.meetingUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
            >
              <Video className="h-4 w-4" /> Хичээлд нэгдэх
            </a>
          ) : (
            <p className="rounded-xl border border-ink-600 bg-ink-800/70 px-3 py-2 text-xs text-mist-400">
              Хичээлийн холбоос удахгүй нэмэгдэнэ
            </p>
          )}
        </div>

        {enrollment?.status === 'PAID' && detail.vipDays > 0 && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-mist-100">
            <Crown className="mt-0.5 h-4 w-4 shrink-0 text-modifier" />
            {enrollment.vipEndsAt && Date.parse(enrollment.vipEndsAt) <= Date.now() ? (
              <span>Энэ ангийн VIP эрхийн хугацаа дууссан.</span>
            ) : enrollment.vipGrantedAt ? (
              <span>
                VIP эрх нээгдсэн
                {enrollment.vipEndsAt && <> — {formatDate(enrollment.vipEndsAt)} хүртэл</>}.
              </span>
            ) : classStarted ? (
              <span>VIP эрх тань удахгүй (хэдэн минутын дотор) идэвхжинэ.</span>
            ) : (
              <span>
                Хичээл эхлэх өдөр ({formatDate(detail.classStartsAt)}) таны {detail.vipDays} хоногийн VIP эрх автоматаар нээгдэнэ.
              </span>
            )}
          </div>
        )}
      </div>

      <div className="ce-panel min-w-0 break-words p-4 sm:p-6">
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-mist-50">
          <Megaphone className="h-5 w-5 text-brand" /> Мэдээлэл
        </h3>
        {room.posts.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-ink-600 px-4 py-8 text-center text-sm text-mist-400">
            Одоогоор мэдээлэл оруулаагүй байна. Багш удахгүй хичээлийн мэдээллээ энд оруулна.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {room.posts.map((p) => (
              <li
                key={p.id}
                className={`rounded-xl border px-4 py-4 ${p.isPinned ? 'border-brand/40 bg-brand/5' : 'border-ink-600/80 bg-ink-800/50'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {p.title && <h4 className="font-semibold text-mist-50">{p.title}</h4>}
                    <p className="mt-0.5 text-xs text-mist-500">
                      {classTime(p.createdAt)}
                      {p.authorName && <> · {p.authorName}</>}
                    </p>
                  </div>
                  {p.isPinned && <Pin className="h-4 w-4 shrink-0 text-brand" aria-label="Тогтоосон" />}
                </div>
                <p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-mist-200">{p.body}</p>
                {p.linkUrl && (
                  <a
                    href={p.linkUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-sm text-brand hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Холбоос нээх
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
