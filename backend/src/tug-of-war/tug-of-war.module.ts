// backend/src/tug-of-war/tug-of-war.module.ts
import { Module } from '@nestjs/common';
import { GameSocketsModule } from '../game-sockets/game-sockets.module';
import { GamesModule } from '../games/games.module';
import { TugOfWarGateway } from './tug-of-war.gateway';
import { TugOfWarService } from './tug-of-war.service';

@Module({
  // GameSocketsModule — зочин/гишүүний socket таних тэмдэг + өдрийн лимит; GamesModule — оноо бүртгэх
  imports: [GameSocketsModule, GamesModule],
  providers: [TugOfWarService, TugOfWarGateway],
})
export class TugOfWarModule {}
