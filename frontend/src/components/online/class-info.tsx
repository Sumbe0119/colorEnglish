'use client';

import { useState } from 'react';
import { CalendarDays, Clock, UsersRound, UserRound, CalendarClock } from 'lucide-react';
import { ENROLL_STATE_LABELS, type OnlineClassSummary } from '@/lib/online-class-services';

const time = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ulaanbaatar', month: 'numeric', day: 'numeric', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function classTime(iso: string) {
  const p = Object.fromEntries(time.formatToParts(new Date(iso)).map(v => [v.type, v.value]));
  return `${p.year}.${p.month.padStart(2,'0')}.${p.day.padStart(2,'0')} · ${p.hour}:${p.minute}`;
}

export function ClassCover({ course }: { course: OnlineClassSummary }) {
  const [broken, setBroken] = useState('');
  if (course.coverUrl && course.coverUrl !== broken) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt="" src={course.coverUrl} onError={() => setBroken(course.coverUrl!)}
      className="aspect-video w-full rounded-2xl object-cover" />;
  }
  return (
    <svg viewBox="0 0 480 270" aria-hidden="true" className="block aspect-video w-full rounded-2xl">
      <rect width="480" height="270" rx="20" fill="#142950"/>
      <circle cx="394" cy="38" r="126" fill="#203d77"/>
      <circle cx="95" cy="215" r="52" fill="#284888"/>
      <g transform="rotate(-8 198 137)">
        <path d="M94 62 Q94 42 114 42 H250 Q270 42 270 62 V159 Q270 179 250 179 H158 L109 211 V179 Q94 179 94 159Z" fill="#97f0d8"/>
        <text x="182" y="139" textAnchor="middle" fontFamily="Georgia,serif" fontWeight="bold" fontSize="86" fill="#112751">Aa</text>
      </g>
      <g transform="translate(245 109) rotate(8 72 56)">
        <path d="M0 24 Q0 0 24 0 H119 Q143 0 143 24 V82 Q143 106 119 106 H115 V134 L77 106 H24 Q0 106 0 82Z" fill="#ffcb72"/>
        {[26,46,66,86,106].map((x,i)=><path key={x} d={`M${x} ${[48,36,24,39,46][i]} V${[58,70,82,67,60][i]}`} stroke="#142950" strokeWidth="10" strokeLinecap="round"/>)}
      </g>
      <path d="M343 42v39m-19-19h38M62 115v24m-12-12h24" stroke="white" strokeWidth="6" strokeLinecap="round"/>
    </svg>
  );
}

export function ClassInfo({ course: c, paid, pending, full }: {
  course: OnlineClassSummary; paid?: boolean; pending?: boolean; full?: boolean;
}) {
  const Heading = full ? 'h1' : 'h2';
  return (
    <div className="min-w-0 break-words">
      <span className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
        <span className="h-2 w-2 rounded-full bg-current" />
        {paid ? 'Ангийн өрөө' : pending ? 'Төлбөр хүлээгдэж байна' : ENROLL_STATE_LABELS[c.enrollState]}
      </span>
      <Heading className="mt-3 font-display text-2xl font-extrabold tracking-tight text-mist-50 sm:text-3xl">{c.title}</Heading>
      <div className="mt-4 space-y-2.5 text-sm leading-5 text-mist-200 [&_p]:flex [&_p]:items-start [&_p]:gap-2.5 [&_svg]:mt-0.5 [&_svg]:shrink-0 [&_svg]:text-brand">
        {c.teacherName && <p><UserRound size={16}/>{c.teacherName}</p>}
        <p><CalendarDays size={16}/>Эхлэх өдөр · {classTime(c.classStartsAt)}</p>
        {c.scheduleText && <p><Clock size={16}/>{c.scheduleText}</p>}
        {full && !paid && <p><CalendarClock size={16}/><span>Элсэлт · {classTime(c.enrollStartsAt)} – {classTime(c.enrollEndsAt)}</span></p>}
        <p><UsersRound size={16}/>{paid ? `${c.enrolledCount} сурагч` : `${c.capacity} суудлаас ${c.seatsLeft} сул`}</p>
      </div>
      {full && <p className="mt-3 text-xs text-mist-400">Улаанбаатарын цагаар</p>}
    </div>
  );
}