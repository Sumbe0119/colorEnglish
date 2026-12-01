'use client';

import { useEffect, useState, type RefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  /** Гүйлгэх хайрцаг (AppShell-ийн <main>). Өгөхгүй бол window-ийг ажиглана. */
  scrollerRef?: RefObject<HTMLElement>;
  /** Хэдэн px доош гүйлгэсний дараа товч гарч ирэх */
  threshold?: number;
  /** Байрлал дарах (жишээ нь mobile tab bar-ын дээр) */
  className?: string;
};

/** Доош гүйлгэсэн үед баруун доод буланд гарах «Дээш буцах» товч */
export function ScrollToTopButton({ scrollerRef, threshold = 600, className }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const scroller = scrollerRef?.current ?? null;
    const read = () => (scroller ? scroller.scrollTop : window.scrollY);
    const onScroll = () => setVisible(read() > threshold);

    onScroll();
    const source: HTMLElement | Window = scroller ?? window;
    source.addEventListener('scroll', onScroll, { passive: true });
    return () => source.removeEventListener('scroll', onScroll);
  }, [scrollerRef, threshold]);

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const options: ScrollToOptions = { top: 0, behavior: reduceMotion ? 'auto' : 'smooth' };
    if (scrollerRef?.current) scrollerRef.current.scrollTo(options);
    else window.scrollTo(options);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={scrollToTop}
          initial={{ opacity: 0, y: 12, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.9 }}
          transition={{ duration: 0.2 }}
          whileTap={{ scale: 0.92 }}
          aria-label="Дээш буцах"
          title="Дээш буцах"
          className={cn(
            "fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-brand/40 bg-ink-900/95 text-brand shadow-lg shadow-black/40 backdrop-blur-md transition-colors hover:bg-brand hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 sm:right-6 md:bottom-8 md:right-8",
            className,
          )}
        >
          <ArrowUp className="h-5 w-5" aria-hidden />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
