import b from './2026-b.json';
import c from './2026-c.json';
import d from './2026-d.json';
import { papers } from './official';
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
  sourceUrl: 'https://www.eec.mn/api/files/cmuax50uv003v6295c2bpb320/download',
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

// Reuse only the shared task structure. Passages and solutions belong to each paper.
function practicePaper(paper: typeof papers[number], data: typeof b | typeof c | typeof d): EshExam {
  let cursor = 0;
  const passages: Record<string, string> = data.passages;
  const sections = ESH_2026_A.sections.map(section => ({
    ...section,
    tasks: section.tasks.map(({id, title, titleMn, points, questions}) => {
      const start = cursor;
      cursor += questions.length;
      const source = passages[start + 1];
      return {
        id, title, titleMn, points,
        questions: data.questions.slice(start, cursor),
        ...(source && {passage: {
          title: start === 38 ? 'Reading' : 'Нөхөх эх',
          summaryMn: source.split(/ (?=In the 1970s|Although it sounds|One of the big|Another benefit|All of these|The Tweenbots experiment|Tweenbots are essentially|Tweenbots move at)/),
        }}),
      };
    }),
  }));
  return {
    ...ESH_2026_A,
    slug: paper.slug, variant: paper.variant, sourceUrl: paper.url,
    title: 'ЭЕШ 2026 · Хувилбар ' + paper.variant,
    summary: '47 сонгох асуулт, 20 нөхөх болон харгалзуулах хариулт. 17, 18-р асуултыг тус бүр 3 оноогоор тооцов.',
    sections,
  };
}

export const ESH_EXAMS: EshExam[] = [
  ESH_2026_A, practicePaper(papers[0], b), practicePaper(papers[1], c), practicePaper(papers[2], d),
];

export function findEshExam(slug: string) {
  return ESH_EXAMS.find((e) => e.slug === slug);
}

export function countEshQuestions(exam: EshExam) {
  return exam.sections.reduce((n, s) => n + s.tasks.reduce((m, t) => m + t.questions.length, 0), 0);
}
