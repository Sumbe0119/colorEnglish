"use client";

import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { speakBrowser } from "@/components/reading/elevenlabs-speech";
import { cn } from "@/lib/utils";

type Chunk = {
  en: string;
  role: string;
  /** Өгүүлбэрийн гишүүний өнгө — tailwind-ийн subject/verb/object/modifier */
  text: string;
  bar: string;
  mn: string;
  note: string;
};

const SENTENCE = "She has been studying English for three years.";
const TRANSLATION = "Тэр гурван жилийн турш Англи хэл сурч байна.";

const CHUNKS: Chunk[] = [
  {
    en: "She",
    role: "Эзэн",
    text: "text-subject",
    bar: "bg-subject",
    mn: "Тэр (эмэгтэй)",
    note: "Үйлдлийг хийж буй хүн. Англи өгүүлбэрт эзэн бараг үргэлж эхэнд ирнэ.",
  },
  {
    en: "has been studying",
    role: "Үйл үг",
    text: "text-verb",
    bar: "bg-verb",
    mn: "сурсаар байгаа",
    note: "Present Perfect Continuous: has/have + been + -ing. Өнгөрсөнд эхэлж, одоо ч үргэлжилж буй үйлдэл.",
  },
  {
    en: "English",
    role: "Хамаатуулагч",
    text: "text-object",
    bar: "bg-object",
    mn: "Англи хэл",
    note: "«Юуг?» гэсэн асуултад хариулна. Монголд үйл үгийн өмнө, англид ард нь ирдэг.",
  },
  {
    en: "for three years",
    role: "Нөхцөл",
    text: "text-modifier",
    bar: "bg-modifier",
    mn: "гурван жилийн турш",
    note: "for + хугацаа: үйлдэл хэр удаан үргэлжилснийг заана. since бол эхэлсэн цагийг заана.",
  },
];

/** Hero-гийн жишээ хичээл: өгүүлбэрийн гишүүн бүр дээр дарж орчуулга, тайлбар, дуудлагыг харна */
export function HeroSentenceDemo({ bare = false }: { bare?: boolean }) {
  const [selected, setSelected] = useState(1);
  const [canSpeak, setCanSpeak] = useState(false);
  const chunk = CHUNKS[selected];

  useEffect(() => {
    setCanSpeak("speechSynthesis" in window);
  }, []);

  // Жижиг chunky товч — доод ирмэг нь хатуу сүүдэр, дарахад доош сууна
  const listenButton =
    "inline-flex items-center gap-1.5 rounded-xl border-2 border-b-4 border-ink-600 bg-ink-800 px-3 py-1.5 text-xs font-bold text-mist-100 transition-[transform,background-color] hover:bg-ink-700 active:translate-y-0.5 active:border-b-2";

  return (
    <div className={cn("text-left", !bare && "rounded-3xl border-2 border-ink-700 bg-ink-800/70 p-5 backdrop-blur sm:p-6")}>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <p className="mr-auto text-xs font-bold uppercase tracking-widest text-mist-400">Жишээ хичээл</p>
        <span className="rounded-lg border border-brand/40 bg-brand/10 px-2 py-0.5 font-mono text-xs font-semibold text-brand">B1</span>
        <span className="rounded-lg border border-ink-600 px-2 py-0.5 text-xs text-mist-300">Present Perfect Continuous</span>
      </div>

      <p className="mb-3 font-display text-base font-extrabold text-mist-50">Үг дээр дарж утгыг нь хар</p>

      {/* Өгүүлбэрийн задаргаа — үг бүрийн доор үүрэг нь бичигдэнэ (өнгөнөөс гадна текстээр) */}
      <div role="group" aria-label="Өгүүлбэрийн гишүүд" className="flex flex-wrap items-start gap-2">
        {CHUNKS.map((c, i) => {
          const active = i === selected;
          return (
            <button
              key={c.en}
              type="button"
              aria-pressed={active}
              onClick={() => setSelected(i)}
              className={cn(
                "rounded-2xl border-2 border-b-4 px-3 py-2 text-left transition-[transform,border-color,background-color] active:translate-y-0.5 active:border-b-2",
                active ? "border-brand bg-brand/10" : "border-ink-600 bg-ink-800 hover:bg-ink-700",
              )}
            >
              <span className={cn("block font-display text-lg font-extrabold sm:text-xl", c.text)}>{c.en}</span>
              <span className={cn("mt-1 block h-1 rounded-full", c.bar)} aria-hidden />
              <span className="mt-1 block whitespace-nowrap text-[11px] font-bold uppercase tracking-wider text-mist-400">{c.role}</span>
            </button>
          );
        })}
      </div>

      {/* Сонгосон гишүүний тайлбар */}
      <div aria-live="polite" className="mt-4 rounded-2xl border-2 border-ink-600 bg-ink-900/70 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-display text-base font-semibold">
            <span className={chunk.text}>{chunk.en}</span>
            <span className="text-mist-400"> — </span>
            <span className="text-mist-50">{chunk.mn}</span>
          </p>
          {canSpeak && (
            <button type="button" onClick={() => speakBrowser(chunk.en)} className={listenButton}>
              <Volume2 className="h-3.5 w-3.5" aria-hidden /> Сонсох
            </button>
          )}
        </div>
        <p className="mt-2 text-sm leading-relaxed text-mist-300">{chunk.note}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ink-700 pt-4">
        <p className="text-sm text-mist-300">
          <span className="text-mist-400">Орчуулга: </span>
          {TRANSLATION}
        </p>
        {canSpeak && (
          <button type="button" onClick={() => speakBrowser(SENTENCE)} className={listenButton}>
            <Volume2 className="h-3.5 w-3.5" aria-hidden /> Бүтэн өгүүлбэр сонсох
          </button>
        )}
      </div>
    </div>
  );
}
