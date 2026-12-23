// frontend/src/components/dashboard/dashboard-data.ts
// Самбарын тооцоолол — дараагийн алхам, эхлэх алхмуудын жагсаалт (UI-гүй, цэвэр функцууд)
import type { HomeLevel } from '@/components/home/grammar-levels';
import { GRAMMAR_LEVEL_HREF, grammarLevelFor, type LearningOverview } from '@/lib/learning-overview';

export type DashboardLevel = Pick<HomeLevel, 'code' | 'name' | 'canDo' | 'href' | 'ruleCount' | 'topics'>;

export type NextStep = { label: string; detail: string; href: string };

export type StartStep = {
  id: string;
  title: string;
  detail: string;
  href: string;
  cta: string;
  done: boolean;
  optional?: boolean;
};

/** Шинэ хэрэглэгч — ямар ч хэсэгт суралцаж эхлээгүй */
export function isFreshLearner(o: LearningOverview) {
  return (
    o.grammar.every((g) => g.viewed === 0) && o.reading.started === 0 && o.games.totalPlays === 0 && o.listening.attempts === 0
  );
}

/** Санал болгох түвшнээс эхлэн дуусаагүй эхний дүрмийн түвшин */
export function grammarFocus(o: LearningOverview) {
  const start = grammarLevelFor(o.recommendedLevel);
  const startIndex = Math.max(0, o.grammar.findIndex((g) => g.level === start));
  const ordered = [...o.grammar.slice(startIndex), ...o.grammar.slice(0, startIndex)];
  const focus = ordered.find((g) => g.passed < g.total) ?? o.grammar[startIndex] ?? { level:start, passed:0, total:0, viewed:0 };
  return { ...focus, code: focus.level.toUpperCase(), href: GRAMMAR_LEVEL_HREF[focus.level] };
}

/** Самбарын гол товч — одоо юу хийх вэ */
export function nextStep(o: LearningOverview): NextStep {
  if (o.profile && !o.profile.onboardingCompleted) {
    return { label: 'Танилцах судалгаагаа дуусгах', detail: '2 минут — зорилго, түвшингээ хэлээрэй', href: '/onboarding' };
  }
  const g = grammarFocus(o);
  if (g.viewed === 0) {
    return { label: `${g.code} дүрмийн эхний хичээлээ эхлэх`, detail: 'Монгол тайлбартай, өнгөт жишээтэй — 5 минут', href: g.href };
  }
  if (o.reading.lastStory && o.reading.completed < o.reading.started) {
    return {
      label: `«${o.reading.lastStory.title}» үргэлжлүүлэх`,
      detail: 'Сүүлд уншиж байсан өгүүллэг',
      href: `/reading/${o.reading.lastStory.id}`,
    };
  }
  return { label: `${g.code} дүрмийн хичээлээ үргэлжлүүлэх`, detail: `${g.passed}/${g.total} хичээлд тэнцсэн`, href: g.href };
}

export function startSteps(o: LearningOverview): StartStep[] {
  const g = grammarFocus(o);
  return [
    {
      id: 'level',
      title: 'Түвшнээ мэдэх',
      detail: 'Түвшин тогтоох тест — 40 асуулт, ~15 минут. A1–C1 хүртэл, чадвар бүрийн задаргаатай.',
      href: '/placement-test',
      cta: 'Тест өгөх',
      done: Boolean(o.placementTest),
    },
    {
      id: 'style',
      title: 'Суралцах арга барилаа тодорхойлох',
      detail: 'Харааны, сонсголын, унших, хийж сурах — аль нь танд тохирохыг мэдээд зөвлөмж ав.',
      href: '/learning-style?next=/dashboard',
      cta: 'Тодорхойлох',
      done: Boolean(o.profile?.learningStyleCompleted),
    },
    {
      id: 'grammar',
      title: 'Эхний дүрмийн хичээлээ үзэх',
      detail: `${g.code} түвшнээс эхэл. Хичээл бүр монгол тайлбар, өнгөт жишээ, богино шалгалттай.`,
      href: g.href,
      cta: 'Хичээл үзэх',
      done: o.grammar.some((x) => x.viewed > 0),
    },
    {
      id: 'reading',
      title: 'Эхний өгүүллэгээ унших',
      detail: 'Үг дээр дарж монгол орчуулга, дуудлагыг харна. Шинэ үгээ хадгалаад дараа нь давтана.',
      href: '/reading',
      cta: 'Өгүүллэг сонгох',
      done: o.reading.started > 0 || o.reading.savedWords > 0,
    },
    {
      id: 'game',
      title: 'Нэг тоглоом тоглох',
      detail: 'Өгүүлбэр бүтээх тоглоомоос эхлэхэд хамгийн тохиромжтой — үгсээс зөв өгүүлбэр угсарна.',
      href: '/sentence-builder',
      cta: 'Тоглох',
      done: o.games.totalPlays > 0 || o.listening.attempts > 0,
    },
    {
      id: 'mbti',
      title: 'Зан чанарын тест',
      detail: 'Зан чанартаа тохирсон суралцах зөвлөмж авна.',
      href: '/mbti',
      cta: 'Тест өгөх',
      done: Boolean(o.profile?.mbtiType),
      optional: true,
    },
  ];
}
