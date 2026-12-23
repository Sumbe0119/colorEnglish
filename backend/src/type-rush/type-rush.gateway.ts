import { allowedOrigins } from '../origins';
// backend/src/type-rush/type-rush.gateway.ts
// Socket.IO gateway: /type-rush namespace, path /api/socket.io.
// Холболт: JWT access token (handshake.auth.token) байвал token + төхөөрөмжийн session шалгалт давна (буруу бол татгалзана);
// token-гүй бол зочин ("guest:<id>", "Зочин 1234") — тоглож болно, оноо нь бүртгэгдэхгүй (GameSocketIdentity).
// Өдрийн лимит (VIP биш гишүүн — өдөрт 3): өрөө үүсгэх/нэгдэхэд шалгана, уралдаан эхлэхэд дахин шалгаж
// эрхгүйг нь өрөөнөөс гаргаад ("play:limit"), үлдсэн гишүүн бүрт тоглолт бүртгэнэ (GamePlayGate).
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
import { GamesService, type PlayAllowance } from '../games/games.service';
import { Namespace, Socket } from 'socket.io';
import { GamePlayGate, PlayLimitError, type ExhaustedPlayer } from '../game-sockets/game-play-gate';
import { GameSocketIdentity, isGuestId, type SessionMePayload, type SocketIdentity } from '../game-sockets/game-socket-identity';
import { RoomError, TypeRushService } from './type-rush.service';
import { RaceLevel, RoomState } from './type-rush.types';

type Ack<T> = { ok: true; data: T } | { ok: false; code: string; message: string; allowance?: PlayAllowance };

interface AuthedSocket extends Socket {
  data: { user: SocketIdentity; guestToken?: string };
}

const GAME = GameKind.TYPE_RUSH;

@WebSocketGateway({
  namespace: '/type-rush',
  path: '/api/socket.io',
  cors: { origin: allowedOrigins(process.env.NODE_ENV, process.env.CORS_ORIGINS), credentials: true },
})
export class TypeRushGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(TypeRushGateway.name);
  private sweepTimer: NodeJS.Timeout | null = null;
  /** Эхлүүлж буй (эрх шалгаж, тоглолт бүртгэж буй) өрөөнүүд — давхар эхлүүлэх, энэ үед нэгдэхээс сэргийлнэ */
  private readonly starting = new Set<string>();

  @WebSocketServer()
  server!: Namespace;

  constructor(
    private readonly identity: GameSocketIdentity,
    private readonly gate: GamePlayGate,
    private readonly rooms: TypeRushService,
    private readonly games: GamesService,
  ) {}

  onModuleInit() {
    this.rooms.onRoomChanged = (room) => this.emitRoom(room);
    // Онлайн уралдаан дуусгасан гишүүний WPM-ийг leaderboard-д бүртгэнэ (зочныг хэзээ ч биш)
    this.rooms.onPlayerFinished = (i) => {
      if (isGuestId(i.userId)) return;
      this.games.recordQuietly(i.userId, GAME, i.wpm, { mode: 'online', level: i.level, ms: i.ms, code: i.code, players: i.players });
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
    // Handshake дээр нэвтрэлт шалгана — token буруу бол client талд connect_error ирнэ; token-гүй бол зочин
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
    // Хуучин өрөөндөө дахин холбогдож байвал буцааж оруулна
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
  onList(): Ack<ReturnType<TypeRushService['listOpen']>> {
    return { ok: true, data: this.rooms.listOpen() };
  }

  @SubscribeMessage('room:create')
  async onCreate(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { level?: RaceLevel },
  ): Promise<Ack<RoomState>> {
    return this.guard(async () => {
      await this.gate.assertCanEnter(client.data.user, GAME);
      await this.leaveCurrent(client);
      const room = this.rooms.createRoom(client.data.user, client.id, body?.level ?? 'A1');
      await client.join(room.code);
      this.emitRoom(room);
      this.emitOpenRooms();
      return room;
    });
  }

  @SubscribeMessage('room:join')
  async onJoin(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { code?: string },
  ): Promise<Ack<RoomState>> {
    return this.guard(async () => {
      const target = (body?.code ?? '').trim().toUpperCase();
      const current = this.rooms.getRoomByUser(client.data.user.id);
      // Өөрийн өрөөндөө дахин холбогдох нь шинэ тоглолт биш — лимит шалгахгүй
      if (current?.code !== target) {
        if (this.starting.has(target)) throw new RoomError('IN_PROGRESS', 'Энэ өрөөнд уралдаан эхэлж байна');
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

  @SubscribeMessage('room:pickLane')
  onPickLane(@ConnectedSocket() client: AuthedSocket, @MessageBody() body: { lane: number }): Ack<RoomState> {
    return this.guardSync(() => {
      const room = this.rooms.pickLane(client.data.user.id, Number(body?.lane));
      this.emitRoom(room);
      return room;
    });
  }

  @SubscribeMessage('room:setLevel')
  onSetLevel(@ConnectedSocket() client: AuthedSocket, @MessageBody() body: { level: RaceLevel }): Ack<RoomState> {
    return this.guardSync(() => {
      const room = this.rooms.setLevel(client.data.user.id, body?.level);
      this.emitRoom(room);
      this.emitOpenRooms();
      return room;
    });
  }

  /**
   * Уралдаан эхлүүлэх: (1) өрөөний холбогдсон гишүүдийн өдрийн эрхийг дахин шалгана — эрхгүй болсон нь
   * өрөөнөөс гарч "play:limit" авна (эзэн өөрөө эрхгүй бол эхлүүлэхгүй, эзэн дараагийн хүнд шилжинэ);
   * (2) үлдсэн хүмүүстэй эхлүүлнэ; (3) гишүүн бүрт тоглолт бүртгэнэ (зочинд биш).
   */
  @SubscribeMessage('room:start')
  async onStart(@ConnectedSocket() client: AuthedSocket, @MessageBody() body: { text: string }): Promise<Ack<RoomState>> {
    const uid = client.data.user.id;
    const current = this.rooms.getRoomByUser(uid);
    if (!current) return this.toAckError(new RoomError('NO_ROOM', 'Та ямар ч өрөөнд байхгүй байна'));
    if (current.hostUserId !== uid) return this.toAckError(new RoomError('NOT_HOST', 'Зөвхөн өрөөний эзэн үүнийг хийнэ'));
    const code = current.code;
    if (this.starting.has(code)) return this.toAckError(new RoomError('IN_PROGRESS', 'Уралдаан эхэлж байна'));
    this.starting.add(code);
    try {
      return await this.guard(async () => {
        const ids = current.players.filter((p) => p.connected).map((p) => p.userId);
        const exhausted = await this.gate.findExhausted(ids, GAME);
        await this.removeExhausted(code, exhausted);
        const mine = exhausted.find((e) => e.userId === uid);
        if (mine) throw mine.error;

        const room = this.rooms.start(uid, String(body?.text ?? ''));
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

  // ---------- Уралдаан ----------

  @SubscribeMessage('race:progress')
  onProgress(@ConnectedSocket() client: AuthedSocket, @MessageBody() body: { progress: number }) {
    const res = this.rooms.progress(client.data.user.id, Number(body?.progress));
    if (!res) return;
    client.to(res.code).emit('race:positions', { userId: client.data.user.id, progress: res.progress });
  }

  @SubscribeMessage('race:finish')
  onFinish(@ConnectedSocket() client: AuthedSocket, @MessageBody() body: { ms: number }): Ack<RoomState> {
    return this.guardSync(() => {
      const room = this.rooms.finish(client.data.user.id, Number(body?.ms));
      this.emitRoom(room);
      if (room.status === 'finished') this.emitOpenRooms();
      return room;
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
