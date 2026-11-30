// backend/src/games/games.service.ts
// Тоглоомын оноо бүртгэх, leaderboard эрэмбэлэх, "Өгүүлбэр бүтээх"-ийн эзэмшсэн өгүүлбэрийг хадгалах.
// Leaderboard = хэрэглэгч бүрийн тоглоом тус бүрийн ШИЛДЭГ оноо (game_bests); "ALL" = бүх тоглоомын шилдэг онооны нийлбэр.
import { createHash } from 'crypto';
import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { GameKind, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import type { LeaderboardScope } from './games.dto';

/** VIP биш хэрэглэгчийн тоглоом тус бүрийн өдрийн тоглолт */
export const FREE_DAILY_PLAYS = 3;
/** Frontend эдгээр кодоор лимитийн дэлгэц харуулна */
export const DAILY_PLAY_LIMIT = 'DAILY_PLAY_LIMIT';
export const NO_ACTIVE_PLAY = 'NO_ACTIVE_PLAY';

export type PlayAllowance = {
  game: GameKind;
  /** VIP / admin / editor */
  unlimited: boolean;
  limit: number;
  used: number;
  /** null — хязгааргүй */
  remaining: number | null;
  /** Дараагийн Улаанбаатарын шөнө дунд (ISO) */
  resetsAt: string;
};

const UB_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Улаанбаатарын (UTC+8) өнөөдрийн эхлэл ба маргаашийн эхлэл */
function ubDayRange(now = Date.now()) {
  const startMs = Math.floor((now + UB_OFFSET_MS) / DAY_MS) * DAY_MS - UB_OFFSET_MS;
  return { start: new Date(startMs), end: new Date(startMs + DAY_MS) };
}

function toAllowance(game: GameKind, unlimited: boolean, used: number, resetsAt: Date): PlayAllowance {
  return {
    game,
    unlimited,
    limit: FREE_DAILY_PLAYS,
    used,
    remaining: unlimited ? null : Math.max(0, FREE_DAILY_PLAYS - used),
    resetsAt: resetsAt.toISOString(),
  };
}

export type LeaderboardEntry = {
  rank: number;
  userId: string;
  name: string;
  avatarUrl: string | null;
  score: number;
  plays: number;
  /** Тоглоом тус бүрийн шилдэг оноо (зөвхөн ALL үед) */
  perGame?: Partial<Record<GameKind, number>>;
};

export type LeaderboardResult = {
  game: LeaderboardScope;
  total: number;
  entries: LeaderboardEntry[];
  /** Нэвтэрсэн хэрэглэгчийн байр (оноогүй бол null) */
  me: { rank: number; score: number; plays: number } | null;
};

export type SubmitScoreResult = {
  game: GameKind;
  score: number;
  best: number;
  isNewBest: boolean;
  rank: number;
  plays: number;
};

/** Нүүр хуудасны нийтийн статистик — нэвтрээгүй зочинд харагдана тул userId, имэйл, avatar, овог буцаахгүй */
export type PublicHomeStats = {
  totalLearners: number;
  totalPlayers: number;
  topPlayers: { rank: number; name: string; score: number; games: number }[];
};

const DEFAULT_LIMIT = 50;
/** Нэвтрээгүй зочинд харуулах leaderboard-ын дээд мөр */
const GUEST_LEADERBOARD_MAX = 50;
const PUBLIC_STATS_TTL_MS = 60_000;
const PUBLIC_TOP_LIMIT = 5;

@Injectable()
export class GamesService {
  /** Нийтийн endpoint тул бүх game_bests-ийг минут тутамд л уншина */
  private publicStatsCache: { at: number; data: PublicHomeStats } | null = null;

  async publicHomeStats(): Promise<PublicHomeStats> {
    const cached = this.publicStatsCache;
    if (cached && Date.now() - cached.at < PUBLIC_STATS_TTL_MS) return cached.data;

    const [totalLearners, board] = await Promise.all([
      this.prisma.user.count({ where: { role: 'STUDENT', isActive: true } }),
      this.overallLeaderboard(null, PUBLIC_TOP_LIMIT),
    ]);
    const users = await this.prisma.user.findMany({
      where: { id: { in: board.entries.map((e) => e.userId) } },
      select: { id: true, firstName: true },
    });
    // Зөвхөн нэрийн эхний үг — displayName() имэйлийн хэсэг рүү буцдаг тул энд ашиглахгүй
    const firstNames = new Map(users.map((u) => [u.id, guestFirstName(u.firstName)]));
    const data: PublicHomeStats = {
      totalLearners,
      totalPlayers: board.total,
      topPlayers: board.entries.map((e) => ({
        rank: e.rank,
        name: firstNames.get(e.userId) ?? GUEST_FALLBACK_NAME,
        score: e.score,
        games: Object.keys(e.perGame ?? {}).length,
      })),
    };
    this.publicStatsCache = { at: Date.now(), data };
    return data;
  }

  private readonly logger = new Logger(GamesService.name);

  constructor(
    private prisma: PrismaService,
    private subscriptions: SubscriptionsService,
  ) {}

  // ── Өдрийн тоглолтын лимит (VIP биш: тоглоом тус бүрт өдөрт FREE_DAILY_PLAYS) ──────────────────

  /** Тухайн тоглоомын өнөөдрийн эрх. VIP/admin/editor — хязгааргүй (remaining = null). */
  async playAllowance(userId: string, game: GameKind): Promise<PlayAllowance> {
    const unlimited = await this.subscriptions.hasProAccess(userId);
    const { start, end } = ubDayRange();
    const used = await this.prisma.gamePlay.count({ where: { userId, game, createdAt: { gte: start } } });
    return toAllowance(game, unlimited, used, end);
  }

  /** Бүх тоглоомын өнөөдрийн эрх (нэг дор) */
  async playAllowances(userId: string): Promise<PlayAllowance[]> {
    const unlimited = await this.subscriptions.hasProAccess(userId);
    const { start, end } = ubDayRange();
    const rows = await this.prisma.gamePlay.groupBy({
      by: ['game'],
      where: { userId, createdAt: { gte: start } },
      _count: { _all: true },
    });
    const used = new Map(rows.map((r) => [r.game, r._count._all]));
    return Object.values(GameKind).map((g) => toAllowance(g, unlimited, used.get(g) ?? 0, end));
  }

  /**
   * Тоглолт эхлүүлэх — эрх үлдсэн бол бүртгээд шинэ эрхийг буцаана; үгүй бол 403 DAILY_PLAY_LIMIT.
   * Socket тоглоомууд тоглолт эхлэх үед серверээс дуудна; бусад нь POST /games/plays-ээр.
   */
  async startPlay(userId: string, game: GameKind): Promise<PlayAllowance> {
    const before = await this.playAllowance(userId, game);
    if (!before.unlimited && before.remaining !== null && before.remaining <= 0) {
      throw new ForbiddenException({
        statusCode: 403,
        code: DAILY_PLAY_LIMIT,
        message: `Өнөөдрийн ${FREE_DAILY_PLAYS} тоглолт дууслаа. Маргааш дахин тоглох эсвэл VIP эрхээр хязгааргүй тоглоорой.`,
        allowance: before,
      });
    }
    await this.prisma.gamePlay.create({ data: { userId, game } });
    return toAllowance(game, before.unlimited, before.used + 1, new Date(before.resetsAt));
  }

  /** Өнөөдөр эхлүүлсэн, оноо аваагүй хамгийн сүүлийн тоглолтыг "оноотой" болгоно. Олдвол true. */
  private async consumeOpenPlay(userId: string, game: GameKind): Promise<boolean> {
    const { start } = ubDayRange();
    const open = await this.prisma.gamePlay.findFirst({
      where: { userId, game, createdAt: { gte: start }, scoredAt: null },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });
    if (!open) return false;
    await this.prisma.gamePlay.update({ where: { id: open.id }, data: { scoredAt: new Date() } });
    return true;
  }

  /**
   * Нэг тоглолтын оноог бүртгээд шилдэг оноог шинэчилнэ; буцаахдаа тухайн тоглоомын байрыг хэлнэ.
   * requirePlay: client-ээс ирсэн оноонд (REST) эхлүүлсэн тоглолт заавал байх — VIP биш хэрэглэгч
   * POST /games/plays-гүйгээр оноо хуримтлуулахаас сэргийлнэ. Сонсох (нэг тоглолтод олон оноо) болон
   * socket тоглоомууд (сервер өөрөө эхлүүлдэг) шаардахгүй.
   */
  async submitScore(
    userId: string,
    game: GameKind,
    score: number,
    meta?: Record<string, unknown>,
    opts: { requirePlay?: boolean } = {},
  ): Promise<SubmitScoreResult> {
    const consumed = await this.consumeOpenPlay(userId, game);
    if (opts.requirePlay && !consumed && !(await this.subscriptions.hasProAccess(userId))) {
      throw new ForbiddenException({
        statusCode: 403,
        code: NO_ACTIVE_PLAY,
        message: 'Тоглолт эхлүүлээгүй эсвэл аль хэдийн оноо авсан байна. Дахин тоглож эхлүүлнэ үү.',
      });
    }
    const s = Math.max(0, Math.round(score));
    const best = await this.prisma.$transaction(async (tx) => {
      await tx.gameScore.create({ data: { userId, game, score: s, meta: (meta ?? undefined) as Prisma.InputJsonValue | undefined } });
      const prev = await tx.gameBest.findUnique({ where: { userId_game: { userId, game } } });
      if (!prev) {
        const created = await tx.gameBest.create({ data: { userId, game, bestScore: s, totalScore: s, plays: 1, bestAt: new Date() } });
        return { row: created, isNewBest: true };
      }
      const isNewBest = s > prev.bestScore;
      const updated = await tx.gameBest.update({
        where: { id: prev.id },
        data: {
          plays: { increment: 1 },
          totalScore: { increment: s },
          ...(isNewBest ? { bestScore: s, bestAt: new Date() } : {}),
        },
      });
      return { row: updated, isNewBest };
    });
    const rank = await this.rankOf(game, best.row.bestScore, best.row.bestAt);
    return { game, score: s, best: best.row.bestScore, isNewBest: best.isNewBest, rank, plays: best.row.plays };
  }

  /** Сервер талаас (socket тоглоомууд) оноо бүртгэх — алдаа гарвал лог бичээд үргэлжлүүлнэ. */
  recordQuietly(userId: string, game: GameKind, score: number, meta?: Record<string, unknown>) {
    this.submitScore(userId, game, score, meta).catch((e) => this.logger.warn(`score record failed (${game}, ${userId}): ${String(e)}`));
  }

  async leaderboard(scope: LeaderboardScope, userId: string | null, limit = DEFAULT_LIMIT): Promise<LeaderboardResult> {
    if (scope === 'ALL') return this.overallLeaderboard(userId, limit);
    const game = scope;
    const [rows, total] = await Promise.all([
      this.prisma.gameBest.findMany({
        where: { game, bestScore: { gt: 0 } },
        orderBy: [{ bestScore: 'desc' }, { bestAt: 'asc' }],
        take: limit,
        include: { user: { select: { firstName: true, lastName: true, email: true, avatarUrl: true } } },
      }),
      this.prisma.gameBest.count({ where: { game, bestScore: { gt: 0 } } }),
    ]);
    const entries: LeaderboardEntry[] = rows.map((r, i) => ({
      rank: i + 1,
      userId: r.userId,
      name: displayName(r.user),
      avatarUrl: r.user.avatarUrl,
      score: r.bestScore,
      plays: r.plays,
    }));
    let me: LeaderboardResult['me'] = null;
    if (userId) {
      const mine = await this.prisma.gameBest.findUnique({ where: { userId_game: { userId, game } } });
      if (mine && mine.bestScore > 0) me = { rank: await this.rankOf(game, mine.bestScore, mine.bestAt), score: mine.bestScore, plays: mine.plays };
    }
    return { game, total, entries, me };
  }

  /**
   * Нэвтрээгүй зочны leaderboard: нэр = зөвхөн firstName-ийн эхний үг (эсвэл "Суралцагч"; имэйл хэзээ ч биш),
   * avatarUrl = null, userId = тогтвортой нууц hash (avatar өнгөнд л хэрэглэгдэнэ), limit ≤ 50, me = null.
   */
  async guestLeaderboard(scope: LeaderboardScope, limit = DEFAULT_LIMIT): Promise<LeaderboardResult> {
    const board = await this.leaderboard(scope, null, Math.min(Math.max(1, limit), GUEST_LEADERBOARD_MAX));
    const ids = board.entries.map((e) => e.userId);
    const users = ids.length
      ? await this.prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, firstName: true } })
      : [];
    const firstNames = new Map(users.map((u) => [u.id, guestFirstName(u.firstName)]));
    return {
      ...board,
      me: null,
      entries: board.entries.map((e) => ({
        ...e,
        userId: opaqueUserId(e.userId),
        name: firstNames.get(e.userId) ?? GUEST_FALLBACK_NAME,
        avatarUrl: null,
      })),
    };
  }

  /** Бүх тоглоомын шилдэг онооны нийлбэрээр */
  private async overallLeaderboard(userId: string | null, limit: number): Promise<LeaderboardResult> {
    const rows = await this.prisma.gameBest.findMany({ where: { bestScore: { gt: 0 } }, select: { userId: true, game: true, bestScore: true, plays: true, bestAt: true } });
    const byUser = new Map<string, { score: number; plays: number; firstAt: number; perGame: Partial<Record<GameKind, number>> }>();
    for (const r of rows) {
      const cur = byUser.get(r.userId) ?? { score: 0, plays: 0, firstAt: Infinity, perGame: {} };
      cur.score += r.bestScore;
      cur.plays += r.plays;
      cur.firstAt = Math.min(cur.firstAt, r.bestAt.getTime());
      cur.perGame[r.game] = r.bestScore;
      byUser.set(r.userId, cur);
    }
    const sorted = [...byUser.entries()].sort((a, b) => b[1].score - a[1].score || a[1].firstAt - b[1].firstAt);
    const top = sorted.slice(0, limit);
    const users = await this.prisma.user.findMany({
      where: { id: { in: top.map(([id]) => id) } },
      select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));
    const entries: LeaderboardEntry[] = top.map(([id, v], i) => {
      const u = userMap.get(id);
      return { rank: i + 1, userId: id, name: u ? displayName(u) : 'Хэрэглэгч', avatarUrl: u?.avatarUrl ?? null, score: v.score, plays: v.plays, perGame: v.perGame };
    });
    let me: LeaderboardResult['me'] = null;
    if (userId) {
      const idx = sorted.findIndex(([id]) => id === userId);
      if (idx >= 0) me = { rank: idx + 1, score: sorted[idx][1].score, plays: sorted[idx][1].plays };
    }
    return { game: 'ALL', total: sorted.length, entries, me };
  }

  /** Тухайн оноотой хэрэглэгчийн байр: өөрөөс илүү оноотой (эсвэл ижил оноог эрт авсан) хүний тоо + 1 */
  private async rankOf(game: GameKind, bestScore: number, bestAt: Date): Promise<number> {
    const ahead = await this.prisma.gameBest.count({
      where: { game, OR: [{ bestScore: { gt: bestScore } }, { bestScore, bestAt: { lt: bestAt } }] },
    });
    return ahead + 1;
  }

  // ───────── Өгүүлбэр бүтээх: эзэмшсэн өгүүлбэрүүд ─────────

  async getSentenceMastery(userId: string): Promise<{ keys: string[]; byLevel: Record<number, number> }> {
    const rows = await this.prisma.sentenceMastery.findMany({ where: { userId }, select: { sentenceKey: true, level: true } });
    const byLevel: Record<number, number> = {};
    for (const r of rows) byLevel[r.level] = (byLevel[r.level] ?? 0) + 1;
    return { keys: rows.map((r) => r.sentenceKey), byLevel };
  }

  async addSentenceMastery(userId: string, items: { key: string; level?: number }[]): Promise<{ added: number; total: number }> {
    const data = items
      .map((it) => ({ userId, sentenceKey: it.key.trim().toLowerCase(), level: it.level ?? 0 }))
      .filter((it) => it.sentenceKey.length > 0);
    const res = data.length ? await this.prisma.sentenceMastery.createMany({ data, skipDuplicates: true }) : { count: 0 };
    const total = await this.prisma.sentenceMastery.count({ where: { userId } });
    return { added: res.count, total };
  }

  async resetSentenceMastery(userId: string): Promise<{ removed: number }> {
    const res = await this.prisma.sentenceMastery.deleteMany({ where: { userId } });
    return { removed: res.count };
  }
}

const GUEST_FALLBACK_NAME = 'Суралцагч';

/** Зочинд харуулах нэр: firstName-ийн эхний үг л (овог, имэйл хэзээ ч биш) */
/**
 * Зочинд (нэвтрээгүй) харагдах нууцалсан нэр: нэрийн эхний үгийн эхний 3 үсэг (том үсгээр) + "***" — жишээ нь "БАМ***".
 * Нэр байхгүй бол null (дуудагч "Суралцагч" болгоно). Имэйл, овог, бүтэн нэр хэзээ ч буцаахгүй.
 */
function guestFirstName(firstName: string | null | undefined): string | null {
  const first = firstName?.trim().split(/\s+/)[0];
  if (!first) return null;
  return `${Array.from(first).slice(0, 3).join('').toLocaleUpperCase('mn-MN')}***`;
}

/** Зочинд жинхэнэ userId-г ил гаргахгүй — тогтвортой, буцааж тайлах боломжгүй богино hash */
function opaqueUserId(userId: string): string {
  const salt = process.env.JWT_ACCESS_SECRET ?? '';
  return 'g_' + createHash('sha256').update(`guest-leaderboard:${salt}:${userId}`).digest('hex').slice(0, 16);
}

function displayName(u: { firstName: string | null; lastName: string | null; email: string }): string {
  const first = u.firstName?.trim();
  const last = u.lastName?.trim();
  if (first && last) return `${first} ${last.charAt(0)}.`;
  if (first) return first;
  return u.email.split('@')[0];
}
