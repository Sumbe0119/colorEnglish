// frontend/src/components/games/play-access.tsx
// Тоглоомын эрх — зочин 1 туршилтын тоглолт (энэ browser-т), VIP биш хэрэглэгч тоглоом тус бүрт өдөрт 3,
// VIP хязгааргүй. Тоглолт эхлэхийн өмнө begin() дуудаж, хаагдсан бол GamePlayBlocker харуулна.
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Crown, Heart, Sparkles, UserPlus } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import {
  DAILY_PLAY_LIMIT,
  fetchPlayAllowance,
  GAME_LABELS,
  startGamePlay,
  type GameKind,
  type PlayAllowance,
} from '@/lib/games-services';
import { cn } from '@/lib/utils';

const GUEST_TRIAL_KEY = (game: GameKind) => `ce:guest-trial:${game}`;

function readGuestTrialUsed(game: GameKind) {
  try {
    return localStorage.getItem(GUEST_TRIAL_KEY(game)) === '1';
  } catch {
    return false;
  }
}

export type GamePlayAccess =
  | { kind: 'loading' }
  | { kind: 'guest'; trialUsed: boolean }
  | { kind: 'member'; allowance: PlayAllowance | null };

/**
 * Тоглоомын эрхийн hook.
 * - blocked: тоглолт эхлүүлж болохгүй (зочин туршилтаа ашигласан / өдрийн лимит дууссан) → GamePlayBlocker харуул
 * - begin(): тоглолт эхлэхийн өмнө дуудна. true бол тоглуул; false бол blocked болсон.
 *   Зочны туршилтыг эхлэхэд нь тэмдэглэнэ (хуудсаа сэргээгээд дахин тоглохоос сэргийлнэ).
 *   Нэвтэрсэн хэрэглэгчид POST /games/plays — оноо илгээхэд энэ тоглолт шаардлагатай.
 * - isGuest: зочны оноо хадгалагдахгүй тул оноо илгээхгүй байх ёстой.
 */
export function useGamePlayAccess(game: GameKind) {
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  const [access, setAccess] = useState<GamePlayAccess>({ kind: 'loading' });

  const refresh = useCallback(async () => {
    if (isLoading) return;
    if (!user) {
      setAccess({ kind: 'guest', trialUsed: readGuestTrialUsed(game) });
      return;
    }
    try {
      setAccess({ kind: 'member', allowance: await fetchPlayAllowance(game) });
    } catch {
      // Эрхийг мэдэхгүй бол тоглуулна — backend begin()/оноо илгээх дээр эцсийн шалгалтыг хийнэ
      setAccess({ kind: 'member', allowance: null });
    }
  }, [game, user, isLoading]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  /**
   * record=false — онлайн (socket) тоглоомд: тоглолтыг сервер өөрөө бүртгэдэг тул POST хийхгүй,
   * зөвхөн эрхийг шинэчилж шалгана (зочны туршилтыг мөн адил тэмдэглэнэ).
   */
  const begin = useCallback(async ({ record = true }: { record?: boolean } = {}): Promise<boolean> => {
    if (user && !record) {
      try {
        const allowance = await fetchPlayAllowance(game);
        setAccess({ kind: 'member', allowance });
        return allowance.unlimited || (allowance.remaining ?? 1) > 0;
      } catch {
        return true;
      }
    }
    if (!user) {
      if (readGuestTrialUsed(game)) {
        setAccess({ kind: 'guest', trialUsed: true });
        return false;
      }
      try {
        localStorage.setItem(GUEST_TRIAL_KEY(game), '1');
      } catch {
        /* хувийн горим — энэ удаад л */
      }
      // Одоогийн тоглолт үргэлжилнэ; дараагийнх нь blocked болно
      return true;
    }
    try {
      const allowance = await startGamePlay(game);
      setAccess({ kind: 'member', allowance });
      return true;
    } catch (err: any) {
      const body = err?.response?.data as { code?: string; allowance?: PlayAllowance } | undefined;
      if (err?.response?.status === 403 && body?.code === DAILY_PLAY_LIMIT) {
        setAccess({ kind: 'member', allowance: body.allowance ?? null });
        return false;
      }
      // Сүлжээний алдаа — тоглуулна (оноо нь NO_ACTIVE_PLAY-аар татгалзагдаж магадгүй)
      return true;
    }
  }, [game, user]);

  const blocked =
    (access.kind === 'guest' && access.trialUsed) ||
    (access.kind === 'member' && access.allowance !== null && !access.allowance.unlimited && (access.allowance.remaining ?? 1) <= 0);

  return { access, blocked, begin, refresh, isGuest: access.kind === 'guest' };
}

/** Улаанбаатарын шөнө дунд хүртэлх хугацаа — "5 цаг 20 мин" */
function untilReset(resetsAt: string) {
  const ms = Math.max(0, new Date(resetsAt).getTime() - Date.now());
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `${h} цаг ${m} мин` : `${m} мин`;
}

/** Duolingo-гийн зүрх шиг — өнөөдрийн үлдсэн тоглолт */
export function PlaysLeftBadge({ access, className }: { access: GamePlayAccess; className?: string }) {
  if (access.kind === 'loading') return null;
  if (access.kind === 'guest') {
    return (
      <span className={cn('inline-flex items-center gap-1.5 rounded-xl border-2 border-ink-700 px-2.5 py-1 text-xs font-bold text-mist-300', className)}>
        <UserPlus className="h-3.5 w-3.5 text-brand" aria-hidden />
        {access.trialUsed ? 'Туршилт дууссан' : 'Зочин · 1 туршилт'}
      </span>
    );
  }
  const a = access.allowance;
  if (!a) return null;
  if (a.unlimited) {
    return (
      <span className={cn('inline-flex items-center gap-1.5 rounded-xl border-2 border-modifier/40 bg-modifier/10 px-2.5 py-1 text-xs font-bold text-modifier', className)}>
        <Crown className="h-3.5 w-3.5" aria-hidden /> VIP · хязгааргүй
      </span>
    );
  }
  const left = a.remaining ?? 0;
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-2', className)}>
      <PlaysHearts left={left} limit={a.limit} />
      {/* Худалдан авах CTA — хязгааргүй тоглох */}
      <Link
        href="/billing"
        className="inline-flex items-center gap-1 rounded-xl border-2 border-b-4 border-modifier/50 bg-modifier/10 px-2.5 py-1 text-xs font-extrabold text-modifier transition-colors hover:bg-modifier/20"
      >
        <Crown className="h-3.5 w-3.5" aria-hidden /> VIP-ээр хязгааргүй
      </Link>
    </span>
  );
}

function PlaysHearts({ left, limit }: { left: number; limit: number }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-xl border-2 border-ink-700 px-2.5 py-1 text-xs font-bold text-mist-200"
      title={`Өнөөдөр ${left}/${limit} тоглолт үлдлээ`}
    >
      <span className="flex gap-0.5" aria-hidden>
        {Array.from({ length: limit }, (_, i) => (
          <Heart key={i} className={cn('h-3.5 w-3.5', i < left ? 'fill-danger text-danger' : 'text-ink-600')} />
        ))}
      </span>
      <span className="tabular-nums">
        {left}/{limit}
        <span className="sr-only"> тоглолт өнөөдөр үлдлээ</span>
      </span>
    </span>
  );
}

/** Тоглолт хаагдсан үеийн дэлгэц — зочны туршилт дууссан / өдрийн лимит дууссан */
export function GamePlayBlocker({ game, access }: { game: GameKind; access: GamePlayAccess }) {
  const pathname = usePathname();
  const next = encodeURIComponent(pathname || GAME_LABELS[game].href);
  const title = GAME_LABELS[game].title;

  if (access.kind === 'guest') {
    return (
      <div className="mx-auto max-w-lg px-4 py-12">
        <div className="card-chunky p-6 text-center sm:p-8">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-b-4 border-brand/40 bg-brand/10 text-brand">
            <UserPlus className="h-7 w-7" aria-hidden />
          </span>
          <h2 className="mt-5 text-balance font-display text-2xl font-extrabold text-mist-50">«{title}»-ийг туршиж тогллоо</h2>
          <p className="mx-auto mt-2 max-w-sm text-pretty text-mist-300">
            Үргэлжлүүлэн тоглож, оноогоо цуглуулахын тулд нэвтэрнэ үү. Бүртгэл үнэгүй — өдөр бүр тоглоом бүрт 3 тоглолт.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href={`/register?next=${next}`} className="btn-chunky">
              Үнэгүй бүртгүүлэх
            </Link>
            <Link href={`/login?next=${next}`} className="btn-chunky-ghost">
              Нэвтрэх
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const a = access.kind === 'member' ? access.allowance : null;
  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <div className="card-chunky p-6 text-center sm:p-8">
        <span className="mx-auto flex gap-1" aria-hidden>
          {Array.from({ length: a?.limit ?? 3 }, (_, i) => (
            <Heart key={i} className="h-8 w-8 text-ink-600" />
          ))}
        </span>
        <h2 className="mt-5 text-balance font-display text-2xl font-extrabold text-mist-50">Өнөөдрийн тоглолт дууслаа</h2>
        <p className="mx-auto mt-2 max-w-sm text-pretty text-mist-300">
          «{title}»-д өдөрт {a?.limit ?? 3} удаа тоглож оноо цуглуулна.
          {a ? ` ${untilReset(a.resetsAt)}-ийн дараа сэргэнэ.` : ' Маргааш дахин сэргэнэ.'} VIP эрхээр хязгааргүй тоглоорой.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/billing" className="btn-chunky">
            <Sparkles className="h-5 w-5" aria-hidden /> VIP авах
          </Link>
          <Link href="/leaderboard" className="btn-chunky-ghost">
            Leaderboard үзэх
          </Link>
        </div>
      </div>
    </div>
  );
}
