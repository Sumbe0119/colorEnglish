// backend/src/game-sockets/game-socket-identity.ts
// Онлайн тоглоомын (type-rush, draw-guess, tug-of-war) socket холболтын таних тэмдэг.
// - JWT access token ирвэл (handshake.auth.token эсвэл Bearer header) өмнөх шигээ бүрэн шалгана —
//   буруу / хугацаа дууссан / session хасагдсан бол холболтыг татгалзана (UNAUTHORIZED).
// - Token огт ирээгүй бол зочин: "guest:<random>" id, "Зочин 1234" нэр. Зочны оноо хэзээ ч бүртгэгдэхгүй.
//   Сервер зочинд гарын үсэгтэй guestToken өгнө; client түүнийг (sessionStorage) буцааж илгээвэл
//   дахин холбогдоход (сүлжээ тасрах, хуудас сэргээх) ижил id/нэрээ хадгалж өрөөндөө буцаж орно.
import { randomBytes, randomInt } from 'crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import type { Socket } from 'socket.io';
import { JwtPayload } from '../auth/strategies/jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';
import { SessionsService } from '../sessions/sessions.service';

export const GUEST_ID_PREFIX = 'guest:';
const GUEST_TOKEN_TYPE = 'guest-socket';
const GUEST_TOKEN_TTL = '1d';

export interface SocketIdentity {
  id: string;
  name: string;
  /** Нэвтрээгүй зочин — оноо / тоглолт бүртгэхгүй, leaderboard-д орохгүй */
  guest: boolean;
}

export interface AuthenticatedSocketIdentity extends SocketIdentity {
  /** Зөвхөн зочинд — дахин холбогдоход ижил id-гаа авахад client буцааж илгээнэ */
  guestToken?: string;
}

/** Client-д холбогдсон даруйд илгээх "session:me" */
export interface SessionMePayload {
  userId: string;
  name: string;
  guest: boolean;
  guestToken?: string;
}

export function isGuestId(userId: string): boolean {
  return userId.startsWith(GUEST_ID_PREFIX);
}

interface GuestTokenPayload {
  typ: string;
  gid: string;
  name: string;
}

@Injectable()
export class GameSocketIdentity {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly sessions: SessionsService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Handshake-ийг шалгана. Алдаа шидвэл gateway холболтыг UNAUTHORIZED-ээр татгалзана.
   * Token байхгүй → зочин (татгалзахгүй). Token байгаа ч буруу → өмнөх шигээ татгалзана.
   */
  async authenticate(socket: Socket): Promise<AuthenticatedSocketIdentity> {
    const auth = (socket.handshake.auth ?? {}) as { token?: unknown; guestToken?: unknown };
    const header = socket.handshake.headers.authorization;
    const rawToken = typeof auth.token === 'string' ? auth.token.trim() : '';
    const token = rawToken || (header?.startsWith('Bearer ') ? header.slice(7).trim() : '');

    if (!token) return this.guest(typeof auth.guestToken === 'string' ? auth.guestToken : undefined);

    const secret = this.config.get<string>('JWT_ACCESS_SECRET');
    const payload = await this.jwt.verifyAsync<JwtPayload>(token, { secret });
    if (!payload?.sub || !payload.sid) throw new Error('UNAUTHORIZED');
    await this.sessions.assertActive(payload.sid, payload.sub, payload.role as Role);

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, firstName: true, email: true, isActive: true },
    });
    if (!user || !user.isActive) throw new Error('UNAUTHORIZED');
    const name = user.firstName?.trim() || user.email.split('@')[0];
    return { id: user.id, name, guest: false };
  }

  /** Зочны таних тэмдэг — хүчинтэй guestToken ирвэл түүнийг дахин ашиглана, үгүй бол шинээр үүсгэнэ */
  private async guest(guestToken?: string): Promise<AuthenticatedSocketIdentity> {
    const secret = this.guestSecret();
    if (guestToken) {
      try {
        const p = await this.jwt.verifyAsync<GuestTokenPayload>(guestToken, { secret });
        if (p?.typ === GUEST_TOKEN_TYPE && typeof p.gid === 'string' && isGuestId(p.gid) && typeof p.name === 'string') {
          return { id: p.gid, name: p.name, guest: true, guestToken };
        }
      } catch {
        /* хугацаа дууссан / буруу — шинэ зочин болгоно */
      }
    }
    const id = `${GUEST_ID_PREFIX}${randomBytes(9).toString('base64url')}`;
    const name = `Зочин ${randomInt(1000, 10000)}`;
    const token = await this.jwt.signAsync({ typ: GUEST_TOKEN_TYPE, gid: id, name } satisfies GuestTokenPayload, {
      secret,
      expiresIn: GUEST_TOKEN_TTL,
    });
    return { id, name, guest: true, guestToken: token };
  }

  /** Access token-оос тусдаа secret — зочны token-ыг REST/socket-д access token гэж хүлээн авахгүй */
  private guestSecret(): string {
    return `${this.config.get<string>('JWT_ACCESS_SECRET') ?? ''}:${GUEST_TOKEN_TYPE}`;
  }
}
