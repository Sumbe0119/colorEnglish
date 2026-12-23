// frontend/src/lib/esh/index.ts
// ЭЕШ-ийн тайлбартай хувилбаруудын бүртгэл. Шинэ хувилбар нэмэхдээ энд л бүртгэнэ.
import { GRAMMAR } from '@/lib/esh/2026-a/grammar';
import { VOCABULARY } from '@/lib/esh/2026-a/vocabulary';
import { COMMUNICATION } from '@/lib/esh/2026-a/communication';
import { READING } from '@/lib/esh/2026-a/reading';
import { PART_TWO } from '@/lib/esh/2026-a/part-two';
import type { EshExam } from '@/lib/esh/types';

export const ESH_2026_A: EshExam = {
  slug: '2026-a',
  year: 2026,
  variant: 'А',
  subject: 'Англи хэл',
  title: 'ЭЕШ 2026 · Хувилбар А',
  summary: 'Дүрэм, үгийн сан, харилцаа, унших, үгийн хэлбэр. Асуулт бүрийн зөв хариулт, орчуулга, яагаад зөв, бусад нь яагаад буруу болохыг тайлбарласан.',
  parts: [
    { part: 1, title: 'Нэгдүгээр хэсэг', note: '47 сонгох даалгавар, 80 оноо. Даалгавар бүр 5 хариулттай, нэг нь зөв.' },
    { part: 2, title: 'Хоёрдугаар хэсэг', note: '3 даалгавар, 20 оноо: үгийн хэлбэр, тодорхойлолт ба ойролцоо үг, богино эх нөхөх.' },
  ],
  sections: [GRAMMAR, VOCABULARY, COMMUNICATION, READING, PART_TWO],
};

export const ESH_EXAMS: EshExam[] = [ESH_2026_A];

export function findEshExam(slug: string) {
  return ESH_EXAMS.find((e) => e.slug === slug);
}

export function countEshQuestions(exam: EshExam) {
  return exam.sections.reduce((n, s) => n + s.tasks.reduce((m, t) => m + t.questions.length, 0), 0);
}
