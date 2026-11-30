// backend/src/games/games.controller.ts
// Тоглоомын оноо, leaderboard, өгүүлбэрийн эзэмшил — нэвтэрсэн хэрэглэгч (global JwtAuthGuard)
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { OptionalAuth } from '../auth/decorators/optional-auth.decorator';
import { AddSentenceMasteryDto, LeaderboardQueryDto, PlayAllowanceQueryDto, StartPlayDto, SubmitScoreDto } from './games.dto';
import { GamesService } from './games.service';

@Controller('games')
export class GamesController {
  constructor(private games: GamesService) {}

  /**
   * Нэг тоглолтын оноо бүртгэх (sentence-builder, type-rush solo). Socket тоглоомууд серверээс шууд бүртгэнэ.
   * VIP биш хэрэглэгч эхлээд POST /games/plays-ээр тоглолт эхлүүлсэн байх ёстой (403 NO_ACTIVE_PLAY).
   */
  @Post('scores')
  @HttpCode(HttpStatus.OK)
  submitScore(@CurrentUser('userId') userId: string, @Body() dto: SubmitScoreDto) {
    return this.games.submitScore(userId, dto.game, dto.score, dto.meta, { requirePlay: true });
  }

  /** Өнөөдрийн тоглолтын эрх: ?game=X → нэг тоглоом, үгүй бол бүх тоглоом */
  @Get('plays/allowance')
  allowance(@CurrentUser('userId') userId: string, @Query() q: PlayAllowanceQueryDto) {
    return q.game ? this.games.playAllowance(userId, q.game) : this.games.playAllowances(userId);
  }

  /** Тоглолт эхлүүлэх — эрх дууссан бол 403 DAILY_PLAY_LIMIT (VIP биш: тоглоом тус бүрт өдөрт 3) */
  @Post('plays')
  @HttpCode(HttpStatus.OK)
  startPlay(@CurrentUser('userId') userId: string, @Body() dto: StartPlayDto) {
    return this.games.startPlay(userId, dto.game);
  }

  /** Leaderboard: ?game=ALL|SENTENCE_BUILDER|TYPE_RUSH|DRAW_GUESS&limit=50 */
  /** Зочин (нэвтрээгүй) ч харна — нэр нууцлагдаж, avatar/имэйл/жинхэнэ userId буцаахгүй, limit ≤ 50 */
  @Get('leaderboard')
  @OptionalAuth()
  leaderboard(@CurrentUser('userId') userId: string | undefined, @Query() q: LeaderboardQueryDto) {
    if (!userId) return this.games.guestLeaderboard(q.game ?? 'ALL', q.limit ?? 50);
    return this.games.leaderboard(q.game ?? 'ALL', userId, q.limit ?? 50);
  }

  @Get('sentence-mastery')
  getMastery(@CurrentUser('userId') userId: string) {
    return this.games.getSentenceMastery(userId);
  }

  @Post('sentence-mastery')
  @HttpCode(HttpStatus.OK)
  addMastery(@CurrentUser('userId') userId: string, @Body() dto: AddSentenceMasteryDto) {
    return this.games.addSentenceMastery(userId, dto.items);
  }

  @Delete('sentence-mastery')
  resetMastery(@CurrentUser('userId') userId: string) {
    return this.games.resetSentenceMastery(userId);
  }
}
