import { allowedOrigins } from '../origins';
// backend/src/tug-of-war/tug-of-war.gateway.ts
// Socket.IO gateway: /tug-of-war namespace, path /api/socket.io.
// Холболт: JWT access token (handshake.auth.token) байвал token + төхөөрөмжийн session шалгалт давна (буруу бол татгалзана);
// token-гүй бол зочин ("guest:<id>", "Зочин 1234") — тоглож болно, оноо нь бүртгэгдэхгүй (GameSocketIdentity).
// Өдрийн лимит (VIP биш гишүүн — өдөрт 3): өрөө үүсгэх/нэгдэхэд шалгана, тоглолт эхлэхэд дахин шалгаж
// эрхгүйг нь өрөөнөөс гаргаад ("play:limit"), хоёулаа эрхтэй бол эхлүүлж тоглолт бүртгэнэ (GamePlayGate).
import { Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { GameKind } from '@prisma/client';
import { Namespace, Socket } from 'socket.io';
import { GamesService, type PlayAllowance } from '../games/games.service';
import { GamePlayGate, PlayLimitError, type ExhaustedPlayer } from '../game-sockets/game-play-gate';
import { GameSocketIdentity, isGuestId, type SessionMePayload, type SocketIdentity } from '../game-sockets/game-socket-identity';
import { RoomError, TugOfWarService } from './tug-of-war.service';
import { AnswerResult, Difficulty, RoomState, Team } from './tug-of-war.types';

type Ack<T> = { ok: true; data: T } | { ok: false; code: string; message: string; allowance?: PlayAllowance };

interface AuthedSocket extends Socket {
  data: { user: SocketIdentity; guestToken?: string };
}

const GAME = GameKind.TUG_OF_WAR;

@WebSocketGateway({
  namespace: '/tug-of-war',
  path: '/api/socket.io',
  cors: { origin: allowedOrigins(process.env.NODE_ENV, process.env.CORS_ORIGINS), credentials: true },
})
export class TugOfWarGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(TugOfWarGateway.name);
  private sweepTimer: NodeJS.Timeout | null = null;
  /** Эхлүүлж буй (эрх шалгаж, тоглолт бүртгэж буй) өрөөнүүд — давхар эхлүүлэх, энэ үед нэгдэхээс сэргийлнэ */
  private readonly starting = new Set<string>();

  @WebSocketServer()
  server!: Namespace;

  constructor(
    private readonly identity: GameSocketIdentity,
    private readonly gate: GamePlayGate,
    private readonly rooms: TugOfWarService,
    private readonly games: GamesService,
  ) {}

  onModuleInit() {
    this.rooms.onRoomChanged = (room) => {
      this.emitRoom(room);
      if (room.status === 'finished') this.emitOpenRooms();
    };
    // Гишүүний оноог leaderboard-д бүртгэнэ (зочныг хэзээ ч биш)
    this.rooms.onPlayerFinished = (i) => {
      if (isGuestId(i.userId)) return;
      this.games.recordQuietly(i.userId, GAME, i.score, {
        mode: 'online',
        code: i.code,
        difficulty: i.difficulty,
        team: i.team,
        won: i.won,
        draw: i.draw,
        correct: i.correct,
        wrong: i.wrong,
        durationSec: i.durationSec,
        reason: i.reason,
      });
    };
    this.sweepTimer = setInterval(() => {
      const removed = this.rooms.sweep();
      if (removed.length) this.emitOpenRooms();
    }, 60_000);
  }

  onModuleDestroy() {
    if (this.sweepTimer) clearInterval(this.sweepTimer);
  }

  afterInit(server: Namespace) {
    // Token буруу бол client талд connect_error ирнэ; token-гүй бол зочин
    server.use(async (socket, next) => {
      try {
        const { guestToken, ...user } = await this.identity.authenticate(socket);
        (socket as AuthedSocket).data.user = user;
        (socket as AuthedSocket).data.guestToken = guestToken;
        next();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'UNAUTHORIZED';
        next(new Error(message === 'UNAUTHORIZED' ? 'UNAUTHORIZED' : `UNAUTHORIZED:${message}`));
      }
    });
  }

  handleConnection(client: AuthedSocket) {
    const user = client.data.user;
    const me: SessionMePayload = { userId: user.id, name: user.name, guest: user.guest, guestToken: client.data.guestToken };
    client.emit('session:me', me);
    const room = this.rooms.getRoomByUser(user.id);
    if (room) {
      try {
        const rejoined = this.rooms.joinRoom(user, client.id, room.code);
        void client.join(rejoined.code);
        client.emit('room:state', this.withServerNow(rejoined));
      } catch {
        /* өрөө алга болсон */
      }
    }
    client.emit('rooms:open', this.rooms.listOpen());
  }

  handleDisconnect(client: AuthedSocket) {
    const user = client.data?.user;
    if (!user) return;
    const { room, code } = this.rooms.leaveRoom(user.id, client.id);
    if (room) this.emitRoom(room);
    else if (code) this.server.to(code).emit('room:closed', { code });
    this.emitOpenRooms();
  }

  // ---------- Өрөө ----------

  @SubscribeMessage('rooms:list')
  onList(): Ack<ReturnType<TugOfWarService['listOpen']>> {
    return { ok: true, data: this.rooms.listOpen() };
  }

  @SubscribeMessage('room:create')
  async onCreate(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { difficulty?: Difficulty; durationSec?: number; team?: Team },
  ): Promise<Ack<RoomState>> {
    return this.guard(async () => {
      await this.gate.assertCanEnter(client.data.user, GAME);
      await this.leaveCurrent(client);
      const room = this.rooms.createRoom(client.data.user, client.id, body ?? {});
      await client.join(room.code);
      this.emitRoom(room);
      this.emitOpenRooms();
      return room;
    });
  }

  @SubscribeMessage('room:join')
  async onJoin(@ConnectedSocket() client: AuthedSocket, @MessageBody() body: { code?: string }): Promise<Ack<RoomState>> {
    return this.guard(async () => {
      const target = (body?.code ?? '').trim().toUpperCase();
      const current = this.rooms.getRoomByUser(client.data.user.id);
      // Өөрийн өрөөндөө дахин холбогдох нь шинэ тоглолт биш — лимит шалгахгүй
      if (current?.code !== target) {
        if (this.starting.has(target)) throw new RoomError('IN_PROGRESS', 'Энэ өрөөнд тоглолт эхэлж байна');
        await this.gate.assertCanEnter(client.data.user, GAME);
      }
      if (current && current.code !== target) await this.leaveCurrent(client);
      const room = this.rooms.joinRoom(client.data.user, client.id, target);
      await client.join(room.code);
      this.emitRoom(room);
      this.emitOpenRooms();
      return room;
    });
  }

  @SubscribeMessage('room:leave')
  async onLeave(@ConnectedSocket() client: AuthedSocket): Promise<Ack<null>> {
    return this.guard(async () => {
      await this.leaveCurrent(client);
      this.emitOpenRooms();
      return null;
    });
  }

  @SubscribeMessage('room:pickTeam')
  onPickTeam(@ConnectedSocket() client: AuthedSocket, @MessageBody() body: { team: Team }): Ack<RoomState> {
    return this.guardSync(() => {
      const room = this.rooms.pickTeam(client.data.user.id, body?.team);
      this.emitRoom(room);
      this.emitOpenRooms();
      return room;
    });
  }

  @SubscribeMessage('room:setup')
  onSetup(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { difficulty?: Difficulty; durationSec?: number },
  ): Ack<RoomState> {
    return this.guardSync(() => {
      const room = this.rooms.setup(client.data.user.id, body ?? {});
      this.emitRoom(room);
      this.emitOpenRooms();
      return room;
    });
  }

  /**
   * Тоглолт эхлүүлэх: (1) хоёр тоглогчийн өдрийн эрхийг дахин шалгана — эрхгүй болсон нь өрөөнөөс гарч
   * "play:limit" авна (эзэн эрхгүй бол эзэн нь шилжинэ; өрсөлдөгч эрхгүй бол эзэн шинэ өрсөлдөгч хүлээнэ);
   * (2) хоёулаа эрхтэй бол эхлүүлнэ; (3) гишүүн бүрт тоглолт бүртгэнэ (зочинд биш).
   */
  @SubscribeMessage('room:start')
  async onStart(@ConnectedSocket() client: AuthedSocket, @MessageBody() body: { questions: unknown }): Promise<Ack<RoomState>> {
    const uid = client.data.user.id;
    const current = this.rooms.getRoomByUser(uid);
    if (!current) return this.toAckError(new RoomError('NO_ROOM', 'Та ямар ч өрөөнд байхгүй байна'));
    if (current.hostUserId !== uid) return this.toAckError(new RoomError('NOT_HOST', 'Зөвхөн өрөөний эзэн үүнийг хийнэ'));
    const code = current.code;
    if (this.starting.has(code)) return this.toAckError(new RoomError('IN_PROGRESS', 'Тоглолт эхэлж байна'));
    this.starting.add(code);
    try {
      return await this.guard(async () => {
        const ids = current.players.filter((p) => p.connected).map((p) => p.userId);
        const exhausted = await this.gate.findExhausted(ids, GAME);
        await this.removeExhausted(code, exhausted);
        const mine = exhausted.find((e) => e.userId === uid);
        if (mine) throw mine.error;
        if (exhausted.length) {
          throw new RoomError('OPPONENT_LIMIT', 'Өрсөлдөгчийн өнөөдрийн тоглолт дууссан тул өрөөнөөс гарлаа. Өөр тоглогч хүлээнэ үү.');
        }

        const room = this.rooms.start(uid, body?.questions);
        await this.gate.recordMatchStart(
          room.players.filter((p) => p.connected).map((p) => p.userId),
          GAME,
        );
        this.emitRoom(room);
        this.emitOpenRooms();
        return room;
      });
    } finally {
      this.starting.delete(code);
    }
  }

  @SubscribeMessage('room:again')
  onAgain(@ConnectedSocket() client: AuthedSocket): Ack<RoomState> {
    return this.guardSync(() => {
      const room = this.rooms.again(client.data.user.id);
      this.emitRoom(room);
      this.emitOpenRooms();
      return room;
    });
  }

  // ---------- Тоглолт ----------

  @SubscribeMessage('game:answer')
  onAnswer(@ConnectedSocket() client: AuthedSocket, @MessageBody() body: { qIndex: number; option: number }): Ack<AnswerResult> {
    return this.guardSync(() => {
      const { result, room } = this.rooms.answer(client.data.user.id, Number(body?.qIndex), Number(body?.option));
      this.emitRoom(room);
      if (room.status === 'finished') this.emitOpenRooms();
      return result;
    });
  }

  // ---------- Туслах ----------

  /** Өдрийн эрх нь дууссан тоглогчдыг өрөөнөөс гаргаж, тэдний socket-д "play:limit" илгээнэ */
  private async removeExhausted(code: string, exhausted: ExhaustedPlayer[]) {
    for (const { userId, error } of exhausted) {
      const { room } = this.rooms.leaveRoom(userId);
      for (const s of this.server.sockets.values()) {
        if ((s as AuthedSocket).data?.user?.id !== userId) continue;
        await s.leave(code);
        s.emit('play:limit', { code: error.code, message: error.message, allowance: error.allowance, roomCode: code });
      }
      if (room) this.emitRoom(room);
      else this.server.to(code).emit('room:closed', { code });
    }
    if (exhausted.length) this.emitOpenRooms();
  }

  private async leaveCurrent(client: AuthedSocket) {
    const { room, code } = this.rooms.leaveRoom(client.data.user.id);
    if (code) await client.leave(code);
    if (room) this.emitRoom(room);
    else if (code) this.server.to(code).emit('room:closed', { code });
  }

  private emitRoom(room: RoomState) {
    this.server.to(room.code).emit('room:state', this.withServerNow(room));
  }

  private emitOpenRooms() {
    this.server.emit('rooms:open', this.rooms.listOpen());
  }

  private withServerNow(room: RoomState) {
    return { room, serverNow: Date.now() };
  }

  private async guard<T>(fn: () => Promise<T>): Promise<Ack<T>> {
    try {
      return { ok: true, data: await fn() };
    } catch (err) {
      return this.toAckError(err);
    }
  }

  private guardSync<T>(fn: () => T): Ack<T> {
    try {
      return { ok: true, data: fn() };
    } catch (err) {
      return this.toAckError(err);
    }
  }

  private toAckError(err: unknown): Ack<never> {
    if (err instanceof RoomError) return { ok: false, code: err.code, message: err.message };
    if (err instanceof PlayLimitError) return { ok: false, code: err.code, message: err.message, allowance: err.allowance };
    this.logger.error(err instanceof Error ? err.stack ?? err.message : String(err));
    return { ok: false, code: 'INTERNAL', message: 'Алдаа гарлаа, дахин оролдоно уу' };
  }
}
