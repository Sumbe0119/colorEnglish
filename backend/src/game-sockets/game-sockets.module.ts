// backend/src/game-sockets/game-sockets.module.ts
// Онлайн тоглоомын gateway-уудын нийтлэг хэсэг: зочин/гишүүний socket таних тэмдэг + өдрийн лимитийн шалгалт.
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { GamesModule } from '../games/games.module';
import { GamePlayGate } from './game-play-gate';
import { GameSocketIdentity } from './game-socket-identity';

@Module({
  // Secret-ийг verifyAsync/signAsync дээр ConfigService-ээс шууд өгнө
  imports: [JwtModule.register({}), GamesModule],
  providers: [GameSocketIdentity, GamePlayGate],
  exports: [GameSocketIdentity, GamePlayGate],
})
export class GameSocketsModule {}
