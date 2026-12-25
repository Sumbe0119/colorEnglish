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

const { proofread } = require('./src/reading/proofread.ts');
test('edits preserve offsets for the following word and do not mutate the source',()=>{
 const raw={body:'fromWill.Paris',words:[{startOffset:9,endOffset:14}]};
 const out=proofread(raw,[{start:9,end:14,mn:'Парис'}]);
 expect(out.body).toBe('from Will. Paris');
 expect(raw.body).toBe('fromWill.Paris');
 expect(out.body.slice(out.words[0].startOffset,out.words[0].endOffset)).toBe('Paris');
 expect(out.body.slice(out.sentences[0].start,out.sentences[0].end)).toBe('Paris');
});
