const { evaluate } = require("./src/progress/level-assessment");
const {
  PLACEMENT_QUESTIONS,
  PLACEMENT_BANK_VERSION,
} = require("./src/placement-test/placement-test.bank");
const full = () => ({
  bankVersion: PLACEMENT_BANK_VERSION,
  createdAt: new Date(),
  answers: Object.fromEntries(PLACEMENT_QUESTIONS.map((q) => [q.id, q.answer])),
});
test("all correct reaches C1", () =>
  expect(evaluate(full()).achieved).toBe("C1"));
test("incomplete and incompatible evidence ignored", () => {
  const t = full();
  delete t.answers[PLACEMENT_QUESTIONS[0].id];
  expect(evaluate(t)).toBeNull();
  expect(evaluate({ ...full(), bankVersion: -1 })).toBeNull();
});
test("later bands cannot hide a missing skill", () => {
  const t = full();
  for (const q of PLACEMENT_QUESTIONS.filter(
    (q) => q.band === "B1" && q.skill === "VOCABULARY",
  ))
    t.answers[q.id] = (q.answer + 1) % q.options.length;
  const r = evaluate(t);
  expect(r.achieved).toBe("A2");
  expect(r.focus.skills[1].missing).toBe(2);
});
