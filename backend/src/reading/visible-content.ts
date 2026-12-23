export function visibleReadingContent<
  T extends { body: string; words: unknown[]; isFree: boolean },
>(story: { body: string; chapters: T[] }, isPro: boolean) {
  const chapters = story.chapters.map((ch) =>
    isPro || ch.isFree
      ? { ...ch, canRead: true }
      : { ...ch, body: "", words: [], canRead: false },
  );
  return {
    chapters,
    body: isPro
      ? story.body
      : chapters
          .filter((ch) => ch.canRead)
          .map((ch) => ch.body)
          .join("\n\n"),
  };
}
