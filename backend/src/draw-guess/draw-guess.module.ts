// backend/src/draw-guess/draw-guess.module.ts
import { Module } from '@nestjs/common';
import { GameSocketsModule } from '../game-sockets/game-sockets.module';
import { GamesModule } from '../games/games.module';
import { DrawGuessGateway } from './draw-guess.gateway';
import { DrawGuessService } from './draw-guess.service';

@Module({
  // GameSocketsModule — зочин/гишүүний socket таних тэмдэг + өдрийн лимит; GamesModule — оноо бүртгэх
  imports: [GameSocketsModule, GamesModule],
  providers: [DrawGuessService, DrawGuessGateway],
})
export class DrawGuessModule {}
