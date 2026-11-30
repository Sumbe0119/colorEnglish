// backend/src/games/public-stats.controller.ts
// Нүүр хуудасны нийтийн статистик (нэвтрэх шаардлагагүй): нийт суралцагч, leaderboard-ын эхний 5 (зөвхөн нэр + оноо).
import { Controller, Get } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { GamesService } from './games.service';

@Controller('public')
export class PublicStatsController {
  constructor(private games: GamesService) {}

  @Public()
  @Get('home-stats')
  homeStats() {
    return this.games.publicHomeStats();
  }
}
