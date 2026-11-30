// backend/src/game-sockets/game-play-gate.ts
// Онлайн тоглоомын өдрийн тоглолтын лимит — серверийн эрх мэдэлтэй шалгалт (GamesService дээр).
// - Өрөө үүсгэх / нэгдэх: VIP биш гишүүний өнөөдрийн эрх дууссан бол татгалзана (DAILY_PLAY_LIMIT).
// - Тоглолт эхлэх: оролцогч бүрийн эрхийг яг эхлэхийн өмнө дахин шалгана (gateway эрхгүйг нь өрөөнөөс
//   гаргана), эхэлсний дараа гишүүн бүрт startPlay — тоглолтыг бүртгэнэ. Зочинд юу ч бүртгэхгүй.
import { HttpException, Injectable, Logger } from '@nestjs/common';
import { GameKind } from '@prisma/client';
import { DAILY_PLAY_LIMIT, GamesService, type PlayAllowance } from '../games/games.service';
import { isGuestId, type SocketIdentity } from './game-socket-identity';

/** Gateway-ийн ack алдаа болгон { ok:false, code:'DAILY_PLAY_LIMIT', message, allowance } буцаана */
export class PlayLimitError extends Error {
  readonly code = DAILY_PLAY_LIMIT;
  constructor(
    message: string,
    public readonly allowance: PlayAllowance,
  ) {
    super(message);
  }
}

export function playLimitMessage(allowance: PlayAllowance): string {
  return `Өнөөдрийн ${allowance.limit} тоглолт дууслаа. Маргааш дахин тоглох эсвэл VIP эрхээр хязгааргүй тоглоорой.`;
}

/** Тоглолт эхлэхэд эрхгүй болсон тоглогч — gateway өрөөнөөс гаргаж "play:limit" илгээнэ */
export interface ExhaustedPlayer {
  userId: string;
  error: PlayLimitError;
}

@Injectable()
export class GamePlayGate {
  private readonly logger = new Logger(GamePlayGate.name);

  constructor(private readonly games: GamesService) {}

  /** Өрөө үүсгэх / нэгдэхийн өмнө. Зочин — шалгахгүй (зочны 1 туршилтыг client хянана). */
  async assertCanEnter(user: SocketIdentity, game: GameKind): Promise<void> {
    if (user.guest || isGuestId(user.id)) return;
    const allowance = await this.games.playAllowance(user.id, game);
    if (!allowance.unlimited && (allowance.remaining ?? 1) <= 0) {
      throw new PlayLimitError(playLimitMessage(allowance), allowance);
    }
  }

  /** Тоглолт эхлэхийн өмнө: эрх нь дууссан гишүүд (зочид, VIP хэзээ ч орохгүй) */
  async findExhausted(userIds: string[], game: GameKind): Promise<ExhaustedPlayer[]> {
    const members = [...new Set(userIds.filter((id) => !isGuestId(id)))];
    const rows = await Promise.all(members.map(async (userId) => ({ userId, a: await this.games.playAllowance(userId, game) })));
    return rows
      .filter(({ a }) => !a.unlimited && (a.remaining ?? 1) <= 0)
      .map(({ userId, a }) => ({ userId, error: new PlayLimitError(playLimitMessage(a), a) }));
  }

  /**
   * Тоглолт эхэлсний дараа гишүүн бүрт тоглолт бүртгэнэ. findExhausted-ийн дараах хэдэн мс-д өөр табаар
   * сүүлийн эрхээ ашигласан (race) тоглогчийг тоглолтын дундаас хөөхгүй — энэ удаад бүртгэлгүй тоглуулна.
   */
  async recordMatchStart(userIds: string[], game: GameKind): Promise<void> {
    const members = [...new Set(userIds.filter((id) => !isGuestId(id)))];
    await Promise.all(
      members.map(async (userId) => {
        try {
          await this.games.startPlay(userId, game);
        } catch (err) {
          const code = err instanceof HttpException ? (err.getResponse() as { code?: string })?.code : undefined;
          if (code === DAILY_PLAY_LIMIT) this.logger.warn(`play limit race at match start (${game}, ${userId}) — allowed this match`);
          else this.logger.error(`startPlay failed (${game}, ${userId}): ${String(err)}`);
        }
      }),
    );
  }
}
