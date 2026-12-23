const { visibleReadingContent } = require("./src/reading/visible-content.ts");
const story = {
  body: "free paid",
  chapters: [
    { body: "free", words: ["open"], isFree: true },
    { body: "paid", words: ["restricted"], isFree: false },
  ],
};
test("free reader gets no restricted text or word list", () => {
  const output = visibleReadingContent(story, false);
  expect(output.body).toBe("free");
  expect(output.chapters[0].words).toEqual(["open"]);
  expect(output.chapters[1]).toMatchObject({
    body: "",
    words: [],
    canRead: false,
  });
});
test("subscriber retains full content", () => {
  expect(visibleReadingContent(story, true).chapters[1].words).toEqual([
    "restricted",
  ]);
});
