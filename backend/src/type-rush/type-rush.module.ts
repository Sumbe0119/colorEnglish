// backend/src/type-rush/type-rush.module.ts
import { Module } from '@nestjs/common';
import { GameSocketsModule } from '../game-sockets/game-sockets.module';
import { GamesModule } from '../games/games.module';
import { TypeRushGateway } from './type-rush.gateway';
import { TypeRushService } from './type-rush.service';

@Module({
  // GameSocketsModule — зочин/гишүүний socket таних тэмдэг + өдрийн лимит; GamesModule — оноо бүртгэх
  imports: [GameSocketsModule, GamesModule],
  providers: [TypeRushService, TypeRushGateway],
})
export class TypeRushModule {}
