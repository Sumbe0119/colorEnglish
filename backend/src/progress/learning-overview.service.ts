import {applyAssessment,promotionTitle} from './level-assessment';
// backend/src/progress/learning-overview.service.ts
// Хэрэглэгчийн dashboard — бүх хэсгийн (дүрэм, өгүүллэг, тоглоом, сонсох, тест) явцыг нэг дуудлагаар.
import { Injectable } from '@nestjs/common';
import { GameKind, LevelCode, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { GRAMMAR_FREE_RULES, GRAMMAR_LEVELS, GRAMMAR_RULE_COUNTS, GrammarLevelSlug } from '../grammar/grammar-curriculum';
import { FREE_DAILY_PLAYS } from '../games/games.service';

/** Улаанбаатарын цаг (UTC+8) — тоглоомын өдрийн лимиттэй ижил өдрийн хил */
const UB_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;
const ACTIVITY_WINDOW_DAYS = 60;

function ubDayIndex(date: Date) {
  return Math.floor((date.getTime() + UB_OFFSET_MS) / DAY_MS);
}

@Injectable()
export class LearningOverviewService {
  constructor(
    private prisma: PrismaService,
    private subscriptions: SubscriptionsService,
  ) {}

  async getOverview(userId: string) {
    const assessment=await this.prisma.$transaction(tx=>applyAssessment(tx,userId));
    const promotion=await this.prisma.notification.findFirst({where:{userId,title:promotionTitle,isRead:false},orderBy:{createdAt:'desc'},select:{id:true,body:true}});
    const today = ubDayIndex(new Date());
    const todayStart = new Date(today * DAY_MS - UB_OFFSET_MS);
    const windowStart = new Date((today - ACTIVITY_WINDOW_DAYS) * DAY_MS - UB_OFFSET_MS);

    const [
      profile,
      isVip,
      user,
      grammarRows,
      totalStories,
      storyProgress,
      savedWords,
      lastSavedWord,
      gameBests,
      playsToday,
      listeningTotal,
      listeningCorrect,
      placement,
      activityDays,
    ] = await Promise.all([
      this.prisma.studentProfile.findUnique({ where: { userId } }),
      this.subscriptions.hasProAccess(userId),
      this.prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
      this.prisma.grammarRuleProgress.groupBy({
        by: ['level'],
        where: { userId },
        _count: { viewedAt: true, passedAt: true },
      }),
      this.prisma.readingStory.count({ where: { isPublished: true, isComingSoon: false } }),
      this.prisma.userStoryProgress.findMany({
        where: { userId },
        orderBy: { updatedAt: 'desc' },
        select: { completedAt: true, updatedAt: true, story: { select: { id: true, title: true, coverUrl: true, levelCode: true } } },
      }),
      this.prisma.userReadingWord.count({ where: { userId } }),
      this.prisma.userReadingWord.findFirst({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true, story: { select: { id: true, title: true, coverUrl: true, levelCode: true } } },
      }),
      this.prisma.gameBest.findMany({ where: { userId }, select: { game: true, bestScore: true, plays: true } }),
      this.prisma.gamePlay.count({ where: { userId, createdAt: { gte: todayStart } } }),
      this.prisma.listeningAttempt.count({ where: { userId } }),
      this.prisma.listeningAttempt.count({ where: { userId, correct: true } }),
      this.prisma.placementTest.findFirst({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: { level: true, levelKey: true, paymentStatus: true, createdAt: true },
      }),
      this.activityDays(userId, windowStart),
    ]);

    const staff = user?.role === 'ADMIN' || user?.role === 'EDITOR';

    const grammar = (Object.keys(GRAMMAR_LEVELS) as GrammarLevelSlug[]).map((slug) => {
      const row = grammarRows.find((r) => r.level === GRAMMAR_LEVELS[slug]);
      return {
        level: slug,
        total: GRAMMAR_RULE_COUNTS[slug],
        viewed: row?._count.viewedAt ?? 0,
        passed: row?._count.passedAt ?? 0,
      };
    });

    // Сүүлд үргэлжилсэн өгүүллэг: явц (quiz/race) эсвэл сүүлд хадгалсан үгийн аль шинэ нь
    const lastProgress = storyProgress[0];
    const lastStory =
      lastProgress && (!lastSavedWord || lastProgress.updatedAt >= lastSavedWord.createdAt)
        ? lastProgress.story
        : lastSavedWord?.story ?? null;
    const startedStoryIds = new Set(storyProgress.map((p) => p.story.id));
    if (lastSavedWord) startedStoryIds.add(lastSavedWord.story.id);

    const paidPlacement = placement?.paymentStatus === PaymentStatus.PAID ? placement : null;
    const recommendedLevel: LevelCode =
      profile?.currentLevel ?? paidPlacement?.level ?? profile?.placementLevel ?? profile?.selfAssessedLevel ?? LevelCode.A1;

    return {
      profile: profile
        ? {
            currentLevel: profile.currentLevel,
            selfAssessedLevel: profile.selfAssessedLevel,
            dailyGoalMinutes: profile.dailyGoalMinutes,
            onboardingCompleted: profile.onboardingCompleted,
            dominantLearningStyle: profile.dominantLearningStyle,
            learningStyleCompleted: Boolean(profile.learningStyleCompletedAt),
            mbtiType: profile.mbtiCompletedAt ? profile.mbtiType : null,
          }
        : null,
      recommendedLevel, assessment, promotion,
      access: {
        isVip: isVip || staff,
        staff,
        freeGrammarRules: GRAMMAR_FREE_RULES,
        freeDailyPlays: FREE_DAILY_PLAYS,
      },
      activity: this.streak(activityDays, today),
      grammar,
      reading: {
        totalStories,
        started: startedStoryIds.size,
        completed: storyProgress.filter((p) => p.completedAt).length,
        savedWords,
        lastStory,
      },
      games: {
        totalPlays: gameBests.reduce((sum, g) => sum + g.plays, 0),
        playsToday,
        byGame: Object.values(GameKind).map((game) => {
          const best = gameBests.find((g) => g.game === game);
          return { game, bestScore: best?.bestScore ?? 0, plays: best?.plays ?? 0 };
        }),
      },
      listening: { attempts: listeningTotal, correct: listeningCorrect },
      placementTest: placement
        ? {
            level: paidPlacement ? paidPlacement.level : null,
            levelKey: paidPlacement ? paidPlacement.levelKey : null,
            paid: Boolean(paidPlacement),
            takenAt: placement.createdAt,
          }
        : null,
    };
  }

  /**
   * Суралцсан өдрүүд (UB цагаар) — дүрэм үзэх/шалгалт, өгүүллэгийн явц, үг хадгалах, тоглоом, сонсох.
   * Хуучин StudyStreak хүснэгтийг одоогийн хэсгүүд шинэчилдэггүй тул бодит үйлдлээс тооцно.
   */
  private async activityDays(userId: string, since: Date): Promise<Set<number>> {
    const rows = await this.prisma.$queryRaw<{ day: Date }[]>`
      SELECT DISTINCT date_trunc('day', t.at + interval '8 hours') AS day FROM (
        SELECT "createdAt" AS at FROM game_plays WHERE "userId" = ${userId} AND "createdAt" >= ${since}
        UNION ALL SELECT "createdAt" FROM grammar_quiz_attempts WHERE "userId" = ${userId} AND "createdAt" >= ${since}
        UNION ALL SELECT "viewedAt" FROM grammar_rule_progress WHERE "userId" = ${userId} AND "viewedAt" >= ${since}
        UNION ALL SELECT "updatedAt" FROM user_story_progress WHERE "userId" = ${userId} AND "updatedAt" >= ${since}
        UNION ALL SELECT "createdAt" FROM user_reading_words WHERE "userId" = ${userId} AND "createdAt" >= ${since}
        UNION ALL SELECT "createdAt" FROM listening_attempts WHERE "userId" = ${userId} AND "createdAt" >= ${since}
      ) t`;
    // date_trunc нь UB-ийн өдрийн эхлэлийг UTC timestamp болгож буцаана → өдрийн индекс
    return new Set(rows.map((r) => Math.floor(new Date(r.day).getTime() / DAY_MS)));
  }

  private streak(days: Set<number>, today: number) {
    const activeToday = days.has(today);
    // Өнөөдөр хараахан суралцаагүй бол өчигдрөөс тоолно — streak тасраагүй гэж үзнэ
    let cursor = activeToday ? today : today - 1;
    let streakDays = 0;
    while (days.has(cursor)) {
      streakDays++;
      cursor--;
    }
    let activeDaysLast7 = 0;
    for (let d = today - 6; d <= today; d++) if (days.has(d)) activeDaysLast7++;
    return { streakDays, activeToday, activeDaysLast7 };
  }
}
