// backend/src/games/games.module.ts
import { Module } from '@nestjs/common';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { GamesController } from './games.controller';
import { GamesService } from './games.service';
import { PublicStatsController } from './public-stats.controller';

/**
 * Тоглоомын оноо / leaderboard / өдрийн тоглолтын лимит. GamesService-ийг socket тоглоомын модулиуд
 * (type-rush, draw-guess, tug-of-war) болон listening импортолж ашиглана. VIP эсэхийг SubscriptionsService шалгана.
 */
@Module({
  imports: [SubscriptionsModule],
  controllers: [GamesController, PublicStatsController],
  providers: [GamesService],
  exports: [GamesService],
})
export class GamesModule {}
