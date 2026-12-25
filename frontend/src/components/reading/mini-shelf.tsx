"use client";
import { MiniCards, MiniPhrase } from "./mini-phrase";
import { useEffect, useRef, useState } from "react";
import {
  Snowflake,
  MoonStar,
  TrainFront,
  Sprout,
  Mail,
  Clock,
  ChevronLeft,
  ChevronRight,
  X,
  Languages,
} from "lucide-react";
import { books } from "./mini-books";
const icons = {
  snow: Snowflake,
  moon: MoonStar,
  train: TrainFront,
  seed: Sprout,
  letter: Mail,
  clock: Clock,
};
export function MiniShelf({
  query,
  level,
  userId,
}: {
  query: string;
  level: string;
  userId: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [book, setBook] = useState(books[0]);
  const [page, setPage] = useState(0);
  const [translated, toggle] = useState(true);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width:768px)");
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const [large, resize] = useState(false);
  const origin = useRef<[number, number]>();
  const visible = books.filter(
    (b) =>
      (!level || b.level === level) &&
      (b.title + " " + b.mn).toLowerCase().includes(query),
  );
  const storage = (title: string) => "ce:mini:" + userId + ":" + title;
  function open(b: typeof book) {
    let saved = 0;
    try {
      saved = Number(localStorage.getItem(storage(b.title)));
    } catch {}
    setBook(b);
    setPage(
      Number.isInteger(saved) && saved >= 0 && saved < b.pages.length
        ? saved
        : 0,
    );
    dialog.current?.showModal();
  }
  function move(direction: number) {
    const wide = window.matchMedia("(min-width:768px)").matches;
    const next = wide
      ? Math.floor(page / 2) * 2 + direction * 2
      : page + direction;
    if (next < 0 || next >= book.pages.length) return;
    setPage(next);
    try {
      localStorage.setItem(storage(book.title), String(next));
    } catch {}
  }
  const spread = Math.floor(page / 2);
  if (!visible.length) return null;
  return (
    <section className="my-8">
      <h2 className="mb-4 text-xl font-bold">
        Богино өгүүллэгүүд{" "}
        <span className="text-sm font-normal text-mist-400">
          · Англи, Монгол
        </span>
      </h2>
      <div className="grid grid-cols-2 gap-y-7 sm:grid-cols-3 xl:grid-cols-6">
        {visible.map((b) => {
          const Icon = icons[b.symbol as keyof typeof icons];
          return (
            <button
              key={b.title}
              onClick={() => open(b)}
              className="group min-w-0 text-left"
            >
              <span className="block border-b-[9px] border-[#755639] px-[9%] shadow-[0_5px_4px_-4px_#0007]">
                <span
                  style={{ backgroundColor: b.color }}
                  className="relative flex aspect-[2/3] flex-col items-center justify-between overflow-hidden rounded-r-lg rounded-l-sm px-3 py-5 text-center text-[#fff0ce] shadow-[inset_7px_0_5px_#0003,2px_4px_0_#dbcda9,3px_7px_8px_#0004] transition-transform motion-safe:group-hover:-translate-y-1"
                >
                  <span className="absolute inset-2 left-3 border border-current opacity-30" />
                  <span className="text-xs tracking-widest">{b.level}</span>
                  <Icon strokeWidth={1.2} className="h-1/3 w-2/5" />
                  <span
                    lang="en"
                    className="font-serif text-base font-bold leading-tight sm:text-xl"
                  >
                    {b.title}
                  </span>
                </span>
              </span>
              <span className="mt-3 block px-3 text-sm font-semibold">
                {b.mn}
              </span>
            </button>
          );
        })}
      </div>
      <dialog
        ref={dialog}
        aria-label={book.title}
        className="fixed m-auto max-h-[94dvh] w-[96vw] max-w-4xl overflow-y-auto rounded-xl bg-[#272722] p-2 text-[#fff9e9] backdrop:bg-black/80"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") move(1);
          if (e.key === "ArrowLeft") move(-1);
        }}
      >
        <div className="flex flex-wrap items-center gap-2 px-2 pb-2">
          <strong className="mr-auto font-serif">{book.title}</strong>
          <button
            aria-label="Үсэг томруулах"
            className="h-11 w-11"
            aria-pressed={large}
            onClick={() => resize(!large)}
          >
            Aa
          </button>
          <button
            aria-pressed={translated}
            onClick={() => toggle(!translated)}
            className="flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm aria-pressed:bg-white/15"
          >
            <Languages size={17} />
            Орчуулга
          </button>
          <button
            className="grid h-11 w-11 place-items-center"
            aria-label="Хаах"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <div
          className="grid touch-pan-y grid-cols-1 md:grid-cols-2"
          onTouchStart={(e) =>
            (origin.current = [e.touches[0].clientX, e.touches[0].clientY])
          }
          onTouchEnd={(e) => {
            if (!origin.current) return;
            const dx = e.changedTouches[0].clientX - origin.current[0];
            if (
              Math.abs(dx) > 55 &&
              Math.abs(dx) >
                Math.abs(e.changedTouches[0].clientY - origin.current[1])
            )
              move(dx < 0 ? 1 : -1);
            origin.current = undefined;
          }}
        >
          {book.pages.map(([en, mn], i) => (
            <article
              key={i}
              className={[
                "min-h-[52vh] flex-col bg-[#fbf4df] p-6 text-[#342b21] md:p-10",
                page === i ? "flex" : "hidden",
                spread === Math.floor(i / 2) ? "md:flex" : "md:hidden",
                i % 2
                  ? "md:shadow-[inset_15px_0_18px_-16px_#49321c80]"
                  : "md:shadow-[inset_-15px_0_18px_-16px_#49321c80]",
              ].join(" ")}
            >
              <div className="text-center font-serif text-xs uppercase tracking-widest">
                {book.mn}
              </div>
              <div className="my-auto py-8">
                <p
                  lang="en"
                  className={
                    large
                      ? "font-serif text-3xl leading-relaxed"
                      : "font-serif text-2xl leading-relaxed first-letter:text-5xl first-letter:text-[#946427]"
                  }
                >
                  <MiniPhrase key={en} en={en} userId={userId} />
                </p>
                {translated && (
                  <p
                    lang="mn"
                    className={
                      "mt-6 border-t border-[#bcae90] pt-5 leading-relaxed text-[#64533e] " +
                      (large ? "text-xl" : "text-base")
                    }
                  >
                    {mn}
                  </p>
                )}
              </div>
              <p className="text-center font-serif">— {i + 1} —</p>
            </article>
          ))}
        </div>
        <div className="flex items-center justify-between pt-2">
          <button
            className="flex min-h-11 items-center disabled:opacity-35"
            disabled={wide ? spread === 0 : page === 0}
            onClick={() => move(-1)}
          >
            <ChevronLeft />
            Өмнөх
          </button>
          <span className="md:hidden">
            {page + 1} / {book.pages.length}
          </span>
          <span className="hidden md:inline">
            {spread * 2 + 1}–{spread * 2 + 2} / {book.pages.length}
          </span>
          <button
            className="flex min-h-11 items-center disabled:opacity-35"
            disabled={
              wide
                ? spread === Math.floor((book.pages.length - 1) / 2)
                : page === book.pages.length - 1
            }
            onClick={() => move(1)}
          >
            Дараах
            <ChevronRight />
          </button>
        </div>
        <MiniCards userId={userId} />
      </dialog>
    </section>
  );
}
