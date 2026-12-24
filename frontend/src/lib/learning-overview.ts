// frontend/src/lib/learning-overview.ts
// Хэрэглэгчийн dashboard-ын өгөгдөл (backend: GET /progress/overview)
import { api } from '@/lib/api';
import type { LevelCode } from '@/types/api';
import type { GrammarLevel } from '@/lib/grammar/progress';
import type { LearningStyle } from '@/lib/learning-style';

export type GameKind = 'SENTENCE_BUILDER' | 'TYPE_RUSH' | 'DRAW_GUESS' | 'TUG_OF_WAR' | 'LISTENING';

export type LearningOverview = {
  promotion?: {id:string;body:string}|null;
  assessment?: {achieved:string|null; takenAt:string; correct:number; delta:number|null; focus:{level:string;passed:boolean;skills:{skill:string;label:string;correct:number;total:number;required:number;missing:number}[]}}|null;
  profile: {
    currentLevel: LevelCode;
    selfAssessedLevel: LevelCode | null;
    dailyGoalMinutes: number;
    onboardingCompleted: boolean;
    dominantLearningStyle: LearningStyle | null;
    learningStyleCompleted: boolean;
    mbtiType: string | null;
  } | null;
  /** Профайлын идэвхтэй түвшин */
  recommendedLevel: LevelCode;
  access: { isVip: boolean; staff: boolean; freeGrammarRules: number; freeDailyPlays: number };
  activity: { streakDays: number; activeToday: boolean; activeDaysLast7: number };
  grammar: Array<{ level: GrammarLevel; total: number; viewed: number; passed: number }>;
  reading: {
    totalStories: number;
    started: number;
    completed: number;
    savedWords: number;
    lastStory: { id: string; title: string; coverUrl: string | null; levelCode: LevelCode } | null;
  };
  games: { totalPlays: number; playsToday: number; byGame: Array<{ game: GameKind; bestScore: number; plays: number }> };
  listening: { attempts: number; correct: number };
  placementTest: { level: LevelCode | null; levelKey: string | null; paid: boolean; takenAt: string } | null;
};

export async function getLearningOverview() {
  const { data } = await api.get<LearningOverview>('/progress/overview');
  return data;
}

/** CEFR түвшин → дүрмийн хичээлийн түвшин (B1+ → B1, C2 → C1) */
export function grammarLevelFor(code: LevelCode | null | undefined): GrammarLevel {
  switch (code) {
    case 'A2':
      return 'a2';
    case 'B1':
    case 'B1_PLUS':
      return 'b1';
    case 'B2':
    case 'B2_PLUS':
      return 'b2';
    case 'C1':
    case 'C2':
      return 'c1';
    default:
      return 'a1';
  }
}

export const GRAMMAR_LEVEL_HREF: Record<GrammarLevel, string> = {
  a1: '/rule',
  a2: '/rule/a2',
  b1: '/rule/b1',
  b2: '/rule/b2',
  c1: '/rule/c1',
};
