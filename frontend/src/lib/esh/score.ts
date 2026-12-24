import type { EshExam } from './types';

// 2026 English: 47 questions (80 points), followed by 20 one-point blanks.
export function scoreExam(exam: EshExam, picks: Record<string, string>) {
  let score = 0;
  for (const section of exam.sections) {
    for (const task of section.tasks) {
      for (const q of task.questions) {
        if (picks[q.id] !== q.answer) continue;
        const n = Number(q.label);
        if (section.part === 2 || n <= 6 || (n >= 19 && n <= 27) || (n >= 39 && n <= 44)) score++;
        else if ([17, 18, 32, 33, 45, 46, 47].includes(n)) score += 3;
        else score += 2;
      }
    }
  }
  return score;
}
