// frontend/src/components/esh/esh-scroll-rail.tsx
// Дэлгэцийн баруун ирмэгийн progress шугам: уншсан хэмжээгээр дүүрнэ. Hover хийхэд тэр байрлалын асуултын
// дугаарыг, дарж чирэхэд гүйлгэж дугаарыг харуулна (section/task/асуултын байрлалыг зөвхөн дугаар олоход ашиглана). AppShell-ийн <main> гүйдэг тул гүйлгэх хайрцгийг өөрөө олно.
'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

export type RailMark = { id: string; kind: 'section' | 'task' | 'question'; label: string };

type Scroller = HTMLElement | Window;

/** Sticky мөрийн доор харагдах хэсгийн дээд зах (px) */
const READ_OFFSET = 150;

function findScroller(el: HTMLElement | null): Scroller {
  for (let n = el?.parentElement; n; n = n.parentElement) {
    const oy = getComputedStyle(n).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight) return n;
  }
  return window;
}

const scrollTopOf = (s: Scroller) => (s instanceof Window ? s.scrollY : s.scrollTop);
const viewTopOf = (s: Scroller) => (s instanceof Window ? 0 : s.getBoundingClientRect().top);

/** `tops` дотроос `y`-ээс дээш байрлах, `kind` төрлийн сүүлийн зураас */
function lastBefore(marks: RailMark[], tops: number[], y: number, kind: RailMark['kind']) {
  let idx = -1;
  marks.forEach((m, i) => {
    if (m.kind === kind && tops[i] <= y) idx = i;
  });
  return idx;
}

export function EshScrollRail({ marks, rootRef }: { marks: RailMark[]; rootRef: RefObject<HTMLElement> }) {
  const [mounted, setMounted] = useState(false);
  const [layout, setLayout] = useState<{ start: number; end: number; tops: number[] } | null>(null);
  const [current, setCurrent] = useState(0); // одоогийн байрлал, 0..1
  const [readY, setReadY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [pointer, setPointer] = useState<{ y: number; index: number } | null>(null); // hover / чирэх
  const scrollerRef = useRef<Scroller | null>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  useEffect(() => setMounted(true), []);

  /** Зураас бүрийн байрлал + одоогийн уншиж буй цэгийг дахин тооцно */
  const measure = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    const scroller = (scrollerRef.current ??= findScroller(root));
    const base = scrollTopOf(scroller) - viewTopOf(scroller);
    const tops = marks.map((m) => {
      const el = document.getElementById(m.id);
      return el ? el.getBoundingClientRect().top + base : 0;
    });
    if (!tops.length) return;
    const start = tops[0];
    const end = Math.max(start + 1, root.getBoundingClientRect().bottom + base - READ_OFFSET);
    const y = scrollTopOf(scroller) + READ_OFFSET + 8;
    setLayout({ start, end, tops });
    setReadY(y);
    setCurrent(Math.min(1, Math.max(0, (y - start) / (end - start))));
  }, [marks, rootRef]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    scrollerRef.current = findScroller(root);
    const schedule = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(measure);
    };
    schedule();
    const scroller = scrollerRef.current;
    scroller.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // Тайлбар нээгдэх бүрт өндөр өөрчлөгдөнө
    const ro = new ResizeObserver(schedule);
    ro.observe(root);
    return () => {
      cancelAnimationFrame(frame.current);
      scroller.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      ro.disconnect();
    };
  }, [measure, rootRef]);

  if (!mounted || !layout) return null;

  /** Заагчийн байрлалд харгалзах контентын y ба асуулт */
  const locate = (clientY: number) => {
    const rail = railRef.current!.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientY - rail.top) / rail.height));
    const target = layout.start + f * (layout.end - layout.start);
    let index = lastBefore(marks, layout.tops, target + 1, 'question');
    if (index < 0) index = marks.findIndex((m) => m.kind === 'question');
    return { target, y: clientY - rail.top, index };
  };

  const seek = (clientY: number) => {
    const { target, y, index } = locate(clientY);
    scrollerRef.current?.scrollTo({ top: target - READ_OFFSET, behavior: 'auto' });
    setPointer({ y, index });
  };

  const activeQuestion = lastBefore(marks, layout.tops, readY, 'question');
  const tip = pointer ? marks[pointer.index] : null;

  const rail = (
    <div
      ref={railRef}
      role="slider"
      aria-label="Асуултуудаар гүйлгэх"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(current * 100)}
      aria-valuetext={activeQuestion >= 0 ? `${marks[activeQuestion].label}-р асуулт` : undefined}
      tabIndex={-1}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        seek(e.clientY);
      }}
      onPointerMove={(e) => {
        if (dragging) seek(e.clientY);
        else if (e.pointerType === 'mouse') {
          const { y, index } = locate(e.clientY);
          setPointer({ y, index });
        }
      }}
      onPointerUp={(e) => {
        setDragging(false);
        if (e.pointerType !== 'mouse') setPointer(null);
      }}
      onPointerCancel={() => {
        setDragging(false);
        setPointer(null);
      }}
      onPointerLeave={() => {
        if (!dragging) setPointer(null);
      }}
      className="fixed bottom-44 right-0 top-40 z-30 w-8 cursor-pointer touch-none select-none print:hidden lg:bottom-24 lg:top-28 lg:w-11"
    >
      {/* Шугам — уншсан хэсэг нь цэнхэрээр дүүрнэ */}
      <span className="absolute inset-y-0 right-2 w-1 overflow-hidden rounded-full bg-ink-700" aria-hidden>
        <span
          className={cn('absolute inset-x-0 top-0 rounded-full bg-brand', !dragging && 'transition-[height] duration-150 ease-out')}
          style={{ height: `${current * 100}%` }}
        />
      </span>

      {/* Одоогийн байрлал */}
      <span
        aria-hidden
        className={cn(
          'absolute right-1 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-ink-950 bg-brand shadow-glow',
          !dragging && 'transition-[top] duration-150 ease-out',
          dragging && 'scale-125',
        )}
        style={{ top: `${current * 100}%` }}
      />

      {tip && pointer && (
        <div
          className="pointer-events-none absolute right-10 min-w-10 -translate-y-1/2 whitespace-nowrap rounded-lg border border-brand/50 bg-ink-900/95 px-2.5 py-1 text-center font-display text-base font-extrabold text-brand shadow-lg shadow-black/40 backdrop-blur-md lg:right-12"
          style={{ top: pointer.y }}
        >
          {tip.label}
        </div>
      )}
    </div>
  );

  return createPortal(rail, document.body);
}
