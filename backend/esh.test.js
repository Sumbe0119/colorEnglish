const { validate } = require("./prisma/seed-esh.cjs");
const batch = [
  {
    year: 2025,
    variant: "A",
    source: "https://eec.mn/tasks",
    keySource: "https://www.eec.mn/materials",
    rightsRef: "unit-test",
    questions: [
      {
        id: "test",
        prompt: "fixture",
        points: 1,
        explanationMn: "Тест",
        options: [
          { key: "x", text: "x" },
          { key: "y", text: "y" },
        ],
        answer: "x",
      },
    ],
  },
];
test("accepts structurally valid fixture", () =>
  expect(validate(batch)).toEqual(batch));
test("rejects missing rights and repeated papers", () => {
  expect(() => validate([{ ...batch[0], rightsRef: "" }])).toThrow();
  expect(() => validate([...batch, ...batch])).toThrow();
});
test("rejects unknown key", () => {
  const copy = structuredClone(batch);
  copy[0].questions[0].answer = "z";
  expect(() => validate(copy)).toThrow();
});
