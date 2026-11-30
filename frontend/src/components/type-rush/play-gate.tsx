// frontend/src/components/type-rush/play-gate.tsx
// Онлайн/ганцаарчилсан тоглоомын (type-rush, tug-of-war, draw-guess) тоглолтын эрхийн нийтлэг хэсэг:
// тоглоомын дэлгэц дээрх "эрх дууссан" давхарга, онлайн тоглолт эхлэх/дуусахыг ажиглах hook, нийтлэг socket үйл явдал.
// Эрхийн логик өөрөө components/games/play-access.tsx-д (зочин 1 туршилт, гишүүн өдөрт 3, VIP хязгааргүй).
'use client';

import { useEffect, useRef } from 'react';
import type { Socket } from 'socket.io-client';
import { GamePlayBlocker, useGamePlayAccess } from '@/components/games/play-access';
import { DAILY_PLAY_LIMIT, type GameKind } from '@/lib/games-services';
import type { Ack, PlayLimitEvent, SessionMe } from '@/lib/type-rush-socket';
import { toast } from '@/store/toast-store';

export type GamePlay = ReturnType<typeof useGamePlayAccess>;

/** Тоглоомын (canvas) дэлгэцийг бүхэлд нь бүрхэх "эрх дууссан" давхарга — зочин туршилтаа ашигласан / өдрийн лимит */
export function PlayBlockedOverlay({ game, play }: { game: GameKind; play: GamePlay }) {
  return (
    <div className="ce-scroll absolute inset-0 z-20 overflow-y-auto bg-ink-950/80 backdrop-blur-sm">
      <div className="flex min-h-full items-center justify-center">
        <div className="w-full">
          <GamePlayBlocker game={game} access={play.access} />
        </div>
      </div>
    </div>
  );
}

/**
 * Онлайн өрөө үүсгэх / нэгдэхийн өмнө. Гишүүн — эрхийг серверээс дахин шалгана (begin({ record:false })).
 * Зочин — туршилтаа ашиглаагүй эсэхийг л шалгана; туршилтыг тоглолт бодитоор эхлэхэд тэмдэглэнэ
 * (useOnlineMatchGate), тэгэхгүй бол өрөө үзээд гарсан зочин туршилтаа алдана.
 */
export async function canEnterMatch(play: GamePlay): Promise<boolean> {
  if (play.isGuest) return !play.blocked;
  return play.begin({ record: false });
}

/** Сервер өдрийн лимитээр татгалзсан ack — эрхийг шинэчилнэ (GamePlayBlocker гарна). true бол боловсруулсан. */
export function handlePlayLimitAck(ack: Ack<unknown>, play: GamePlay): boolean {
  if (ack.ok || ack.code !== DAILY_PLAY_LIMIT) return false;
  void play.refresh();
  return true;
}

/**
 * Онлайн тоглоомын socket-ийн нийтлэг үйл явдал:
 * - "session:me" → серверийн өгсөн өөрийн id (зочинд "guest:<id>") — өрөөний тоглогчдоос өөрийгөө танихад
 * - "play:limit" → тоглолт эхлэхэд өдрийн эрх дууссан тул сервер өрөөнөөс гаргасан
 */
export function bindPlaySocketEvents(
  socket: Socket,
  handlers: { onSelf: (userId: string) => void; onRemoved: () => void; play: () => GamePlay },
) {
  socket.on('session:me', (me: SessionMe) => {
    if (me?.userId) handlers.onSelf(me.userId);
  });
  socket.on('play:limit', (ev: PlayLimitEvent) => {
    handlers.onRemoved();
    toast.error(ev?.message || 'Өнөөдрийн тоглолт дууслаа');
    void handlers.play().refresh();
  });
}

/**
 * Онлайн тоглолтын эрхийг тоглолтын явцад хянана (тоглолтыг сервер өөрөө бүртгэдэг):
 * - Тоглолт эхэлмэгц: зочинд 1 туршилтыг тэмдэглэнэ (аль хэдийн ашигласан бол өрөөнөөс гарна);
 *   гишүүнд үлдсэн тоглолтыг (зүрх) шинэчилнэ.
 * - Тоглолт дуусахад: зочны эрхийг шинэчилнэ → туршилт дууссан тул GamePlayBlocker гарна.
 * - Эрх нь дууссан хүн lobby-д буцаж ирвэл өрөөнөөс гарна (GamePlayBlocker).
 */
export function useOnlineMatchGate({
  game,
  play,
  roomCode,
  inMatch,
  finished,
  inLobby,
  leave,
}: {
  game: GameKind;
  play: GamePlay;
  roomCode: string | null;
  inMatch: boolean;
  finished: boolean;
  inLobby: boolean;
  leave: () => void;
}) {
  const playRef = useRef(play);
  playRef.current = play;
  const leaveRef = useRef(leave);
  leaveRef.current = leave;
  const roomRef = useRef(roomCode);
  roomRef.current = roomCode;
  const prevInMatch = useRef(false);
  const prevFinished = useRef(false);

  useEffect(() => {
    const started = inMatch && !prevInMatch.current;
    prevInMatch.current = inMatch;
    if (!started) return;
    const p = playRef.current;
    if (p.isGuest) {
      // Хуудас сэргээгээд (зочны guestToken-оор) ижил тоглолтдоо буцаж орсон бол дахин тооцохгүй
      const code = roomRef.current;
      if (code && readArmedRoom(game) === code) return;
      void p.begin({ record: false }).then((ok) => {
        if (ok && code) writeArmedRoom(game, code);
        if (!ok) {
          toast.info('Зочин тоглоом бүрийг 1 удаа туршина. Үргэлжлүүлэхийн тулд нэвтэрнэ үү.');
          leaveRef.current();
        }
      });
    } else {
      void p.refresh();
    }
  }, [game, inMatch]);

  useEffect(() => {
    const ended = finished && !prevFinished.current;
    prevFinished.current = finished;
    if (ended && playRef.current.isGuest) void playRef.current.refresh();
  }, [finished]);

  // Эрх дууссан (зочны туршилт / гишүүний өнөөдрийн сүүлийн тоглолт) хүн lobby-д үлдвэл эзэн дахин
  // эхлүүлэхэд сервер өрөөнөөс гаргана — түүнийг хүлээлгүй гарч GamePlayBlocker харуулна.
  useEffect(() => {
    if (inLobby && play.blocked) leaveRef.current();
  }, [inLobby, play.blocked]);
}

/** Зочны туршилтыг аль өрөөнд ашигласан (энэ табд) — хуудас сэргээх үед дахин тооцохгүйн тулд */
const ARMED_KEY = (game: GameKind) => `ce:guest-trial-room:${game}`;

function readArmedRoom(game: GameKind) {
  try {
    return sessionStorage.getItem(ARMED_KEY(game));
  } catch {
    return null;
  }
}

function writeArmedRoom(game: GameKind, code: string) {
  try {
    sessionStorage.setItem(ARMED_KEY(game), code);
  } catch {
    /* хувийн горим */
  }
}
