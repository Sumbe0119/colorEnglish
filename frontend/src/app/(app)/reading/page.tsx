// frontend/src/app/reading/page.tsx
"use client";

import { useEffect, useState } from "react";
import { MiniShelf } from "@/components/reading/mini-shelf";
import Link from "next/link";
import { BookOpen, Clock, Gamepad2, Lock, Sparkles } from "lucide-react";
import {
  getReadingAccess,
  getReadingStories,
  ReadingStoryAccess,
  ReadingStorySummary,
  resolveMediaUrl,
} from "@/lib/reading-services";
import { useAuthStore } from "@/store/auth-store";
import { formatLevelCode } from "@/types/api";
import { useReadingLock } from "@/components/reading/reading-lock";

export default function ReadingListPage() {
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("");
  const query = search.trim().toLowerCase();
  const user = useAuthStore((s) => s.user);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const [stories, setStories] = useState<ReadingStorySummary[]>([]);
  const [accessMap, setAccessMap] = useState<Map<string, ReadingStoryAccess>>(
    new Map(),
  );
  const [isPro, setIsPro] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  // Түр хаалт: 9/14 15:00 болтол өгүүллэг нээгдэхгүй, дарвал анхааруулга гарна.
  const { locked, isPro: hasVip, showNotice } = useReadingLock();

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await getReadingStories();
      setStories(list);

      if (user) {
        const access = await getReadingAccess();
        setIsPro(access.isPro);
        setAccessMap(new Map(access.stories.map((s) => [s.id, s])));
      } else {
        setIsPro(false);
        const map = new Map<string, ReadingStoryAccess>();
        list.forEach((s) => {
          map.set(s.id, {
            id: s.id,
            title: s.title,
            levelCode: s.levelCode,
            order: s.order,
            _count: s._count,
            free: false,
            locked: true,
            gamesBlocked: false,
            practiceStoryId: null,
            comingSoonBlocked: !!s.isComingSoon,
            canOpen: !s.isComingSoon,
            quizPassed: false,
            racePassed: false,
            wordsSaved: 0,
            nextStoryId: null,
          });
        });
        setAccessMap(map);
      }
    } catch {
      setStories([]);
      setLoadError("Бүлэгтэй номуудыг ачаалж чадсангүй.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isHydrated) return;
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, user?.id]);

  const filtered = stories.filter(
    (s) =>
      (!level || formatLevelCode(s.levelCode) === level) &&
      (s.title + " " + (s.author ?? "")).toLowerCase().includes(query),
  );
  if (loading || !isHydrated) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="ce-heading">Номын сан</h1>
          <p className="mt-2 text-sm text-mist-400">
            {!locked
              ? "Түвшнээ сонгоод уншиж эхлээрэй. Үнэгүй бүлгүүдийг шууд нээж болно."
              : hasVip
                ? "Өгүүллэгийн сан түр хаалттай байна."
                : "Өгүүллэг унших эрх зөвхөн VIP багцтай хэрэглэгчдэд нээлттэй."}
          </p>
        </div>
        {!isPro && (
          <Link
            href={user ? "/billing" : "/login?next=/billing"}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-bold text-ink-950 hover:bg-brand-hover"
          >
            <Sparkles className="h-4 w-4" />
            VIP нээх
          </Link>
        )}
        {isPro && (
          <Link
            href="/billing"
            className="rounded-full bg-brand/15 px-3 py-1 text-xs font-medium text-brand hover:bg-brand/25"
          >
            VIP идэвхтэй
          </Link>
        )}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <input
          type="search"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-ink-600 bg-ink-900 px-4"
          aria-label="Ном хайх"
          placeholder="Номын нэр, зохиогчоор хайх"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Түвшин"
          className="min-h-11 rounded-xl border border-ink-600 bg-ink-900 px-2"
          value={level}
          onChange={(e) => setLevel(e.target.value)}
        >
          <option value="">Бүх түвшин</option>
          {Array.from(
            new Set([
              "A1",
              "A2",
              "B1",
              ...stories.map((s) => formatLevelCode(s.levelCode)),
            ]),
          )
            .sort()
            .map((l) => (
              <option key={l}>{l}</option>
            ))}
        </select>
      </div>
      <MiniShelf query={query} level={level} userId={user?.id ?? "guest"} />
      <h2 className="mt-10 text-xl font-bold">
        Бүлэгтэй номууд · {filtered.length}
      </h2>
      {stories.length > 0 && !filtered.length && (
        <button
          className="py-4 text-brand"
          onClick={() => {
            setSearch("");
            setLevel("");
          }}
        >
          Тохирох ном олдсонгүй. Шүүлтүүр арилгах
        </button>
      )}
      {loadError && (
        <div className="mt-6 rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
          {loadError}{" "}
          <button onClick={load} className="underline">
            Дахин оролдох
          </button>
        </div>
      )}

      {!loadError && stories.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-ink-600 p-8 text-center">
          <BookOpen className="mx-auto mb-3 h-8 w-8 text-mist-500" />
          <p className="text-mist-400">
            {locked
              ? "Өгүүллэгүүд түр хаалттай байна."
              : "Одоогоор нийтлэгдсэн бүлэгтэй ном байхгүй."}
          </p>
          {locked && hasVip && (
            <p className="mt-1 text-sm text-mist-500">
              9 сарын 14-ний 15:00 цагт дахин нээгдэнэ.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((story) => {
            const access = accessMap.get(story.id);
            const comingSoon = !!story.isComingSoon;
            const comingSoonBlocked = access?.comingSoonBlocked ?? comingSoon;
            const gamesBlocked =
              !comingSoonBlocked && (access?.gamesBlocked ?? false);
            const hasLockedChapters = access?.locked ?? (!isPro && !!user);
            const free = access?.free ?? false;
            const cover = resolveMediaUrl(story.coverUrl);
            const chapters = story._count.chapters;
            const words = story._count.words;
            // Зочин өгүүллэгийн хуудсанд GuestGate (бүртгүүлэх урилга) харна
            const href = !user
              ? `/reading/${story.id}`
              : gamesBlocked && access?.practiceStoryId
                ? `/reading/${access.practiceStoryId}/practice`
                : `/reading/${story.id}`;

            const cardClass =
              "group flex min-w-0 flex-col text-left " +
              (comingSoonBlocked ? "cursor-default" : "");

            // Хаалттай үед карт нь линк биш — дарахад анхааруулга харуулна.
            // Coming soon үед карт дарагдахгүй.
            const CardWrapper = ({
              children,
            }: {
              children: React.ReactNode;
            }) =>
              comingSoonBlocked ? (
                <div className={cardClass} aria-disabled>
                  {children}
                </div>
              ) : locked ? (
                <button
                  type="button"
                  onClick={showNotice}
                  className={cardClass}
                >
                  {children}
                </button>
              ) : (
                <Link href={href} className={cardClass}>
                  {children}
                </Link>
              );

            return (
              <CardWrapper key={story.id}>
                <div className="relative w-full border-b-[9px] border-[#725439] px-[9%] shadow-[0_5px_4px_-4px_#0007]">
                  <div className="relative aspect-[2/3] overflow-hidden rounded-r-md bg-ink-800 shadow-[-3px_0_6px_#0003] transition-transform motion-safe:group-hover:-translate-y-1">
                    {cover ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={cover}
                          alt=""
                          loading="lazy"
                          className="relative z-10 h-full w-full object-cover transition-transform duration-300"
                        />
                      </>
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 bg-[#204b50] p-3 text-[#fff4cf]">
                        <BookOpen className="h-8 w-8" />
                        <p className="line-clamp-4 text-center font-serif text-base font-semibold">
                          {story.title}
                        </p>
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-y-0 left-1 z-20 w-1 border-x border-black/20 bg-white/10" />
                    <span className="absolute left-3 top-3 z-20 rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                      {formatLevelCode(story.levelCode)}
                    </span>
                    {comingSoon && (
                      <span className="absolute bottom-3 right-3 z-20 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-950 shadow">
                        Coming soon
                      </span>
                    )}
                    {gamesBlocked && (
                      <span className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/90 text-ink-950">
                        <Gamepad2 className="h-4 w-4" />
                      </span>
                    )}
                    {!gamesBlocked &&
                      !comingSoonBlocked &&
                      hasLockedChapters && (
                        <span
                          className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-ink-950/80 text-mist-200"
                          title="Зарим бүлэг цоожтой"
                        >
                          <Lock className="h-4 w-4" />
                        </span>
                      )}
                    {free && (
                      <span className="absolute bottom-3 left-3 z-20 rounded-full bg-success/90 px-2 py-0.5 text-[10px] font-semibold text-ink-950">
                        Үнэгүй бүлэг
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex w-full flex-1 flex-col px-3 pt-3">
                  <h2 className="line-clamp-2 font-display text-base font-semibold leading-snug text-mist-50">
                    {story.title}
                  </h2>
                  {story.author && (
                    <p className="mt-1 truncate text-xs text-mist-400">
                      {story.author}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-mist-400">
                    {chapters != null ? `${chapters} бүлэг` : null}
                    {chapters != null ? " · " : ""}
                    {words} үг
                  </p>
                </div>

                <div
                  className={`w-full p-2 ${
                    gamesBlocked ? "border-amber-500/20" : "border-ink-600"
                  }`}
                >
                  {comingSoonBlocked ? (
                    <span className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500/15 py-2.5 text-xs font-semibold text-amber-300">
                      <Clock className="h-3.5 w-3.5" /> Удахгүй нээгдэнэ
                    </span>
                  ) : locked ? (
                    hasVip ? (
                      <span className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500/15 py-2.5 text-xs font-semibold text-amber-300">
                        <Lock className="h-3.5 w-3.5" /> Түр хаалттай
                      </span>
                    ) : (
                      <span className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand/15 py-2.5 text-xs font-semibold text-brand">
                        <Sparkles className="h-3.5 w-3.5" /> VIP эрхээр нээх
                      </span>
                    )
                  ) : gamesBlocked ? (
                    <span className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500/15 py-2.5 text-xs font-semibold text-amber-300">
                      <Gamepad2 className="h-3.5 w-3.5" /> Цээжлэх тоглоом
                    </span>
                  ) : (
                    <span className="flex w-full items-center justify-center rounded-xl bg-brand/15 py-2.5 text-xs font-semibold text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                      Унших
                    </span>
                  )}
                </div>
              </CardWrapper>
            );
          })}
        </div>
      )}
    </div>
  );
}
