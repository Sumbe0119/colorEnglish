import { LevelCode, Prisma } from "@prisma/client";
import {
  PLACEMENT_BANK_VERSION,
  PLACEMENT_BANDS,
  PLACEMENT_SKILLS,
  buildReview,
} from "../placement-test/placement-test.bank";

const order: LevelCode[] = [
  "A1",
  "A2",
  "B1",
  "B1_PLUS",
  "B2",
  "B2_PLUS",
  "C1",
  "C2",
];
const minimum = { GRAMMAR: 3, VOCABULARY: 2, READING: 1 };
const labels = {
  GRAMMAR: "Дүрэм",
  VOCABULARY: "Үгийн сан",
  READING: "Уншиж ойлгох",
};
type Test = { answers: Prisma.JsonValue; bankVersion: number; createdAt: Date };

export function evaluate(test: Test) {
  if (
    test.bankVersion !== PLACEMENT_BANK_VERSION ||
    !test.answers ||
    typeof test.answers !== "object" ||
    Array.isArray(test.answers)
  )
    return null;
  const review = buildReview(test.answers as Record<string, number>);
  if (review.some((q) => q.chosen === null)) return null;
  const bands = PLACEMENT_BANDS.map((level) => {
    const skills = PLACEMENT_SKILLS.map((skill) => {
      const rows = review.filter((q) => q.band === level && q.skill === skill);
      const correct = rows.filter((q) => q.isCorrect).length;
      return {
        skill,
        label: labels[skill],
        correct,
        total: rows.length,
        required: minimum[skill],
        missing: Math.max(0, minimum[skill] - correct),
      };
    });
    return { level, skills, passed: skills.every((s) => !s.missing) };
  });
  const gap = bands.findIndex((b) => !b.passed);
  const achieved =
    gap === 0 ? null : bands[gap < 0 ? bands.length - 1 : gap - 1].level;
  return {
    achieved,
    focus: bands[gap < 0 ? bands.length - 1 : gap],
    bands,
    correct: review.filter((q) => q.isCorrect).length,
    takenAt: test.createdAt,
  };
}

export const promotionTitle = "Баяр хүргэе! Таны түвшин ахилаа";
export async function applyAssessment(
  tx: Prisma.TransactionClient,
  userId: string,
) {
  const tests = await tx.placementTest.findMany({
    where: {
      userId,
      paymentStatus: "PAID",
      bankVersion: PLACEMENT_BANK_VERSION,
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 10,
    select: { answers: true, createdAt: true, bankVersion: true },
  });
  const [latest, prior] = tests
    .map(evaluate)
    .filter((r): r is NonNullable<typeof r> => !!r);
  if (!latest) return null;
  const profile = await tx.studentProfile.findUnique({
    where: { userId },
    select: { currentLevel: true },
  });
  const target = latest.achieved;
  if (
    profile &&
    target &&
    order.indexOf(target) > order.indexOf(profile.currentLevel)
  ) {
    const updated = await tx.studentProfile.updateMany({
      where: { userId, currentLevel: profile.currentLevel },
      data: { currentLevel: target, placementLevel: target },
    });
    if (updated.count)
      await tx.notification.create({
        data: {
          userId,
          title: promotionTitle,
          body:
            profile.currentLevel.replace("_PLUS", "+") +
            " → " +
            target +
            " · Шинэ түвшний хичээлээ эхлүүлээрэй!",
        },
      });
  }
  return {
    achieved: target,
    takenAt: latest.takenAt,
    focus: latest.focus,
    delta: prior ? latest.correct - prior.correct : null,
    correct: latest.correct,
  };
}
