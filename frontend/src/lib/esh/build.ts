// frontend/src/lib/esh/build.ts
// Сонголтуудыг товч бичих туслахууд.
import type { EshOption } from '@/lib/esh/types';

/** A–E үсэгтэй сонголт */
export const abc = (...texts: string[]): EshOption[] => texts.map((text, i) => ({ key: String.fromCharCode(65 + i), text }));

/** 1–5 дугаартай сонголт (хоёрдугаар хэсэг) */
export const num = (...texts: string[]): EshOption[] => texts.map((text, i) => ({ key: String(i + 1), text }));
