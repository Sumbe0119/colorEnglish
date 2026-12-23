const assert = require("node:assert/strict");
const fs = require("node:fs");
const filled = (value) => typeof value === "string" && value.trim().length > 0;
function validate(papers) {
  assert(Array.isArray(papers) && papers.length, "Expected papers");
  const seen = new Set();
  return papers.map(
    ({ year, variant, source, keySource, rightsRef, questions }) => {
      assert(
        [2024, 2025, 2026].includes(year) &&
          ["A", "B", "C", "D"].includes(variant),
      );
      assert(!seen.has(year + variant), "Duplicate paper");
      seen.add(year + variant);
      for (const link of [source, keySource]) {
        const url = new URL(link);
        assert(
          ["https://eec.mn", "https://www.eec.mn"].includes(url.origin) &&
            !url.username &&
            !url.password &&
            url.pathname !== "/",
        );
      }
      assert(filled(rightsRef), "Missing permission reference");
      assert(Array.isArray(questions) && questions.length);
      const ids = new Set();
      for (const q of questions) {
        assert(filled(q.id) && !ids.has(q.id) && filled(q.prompt));
        ids.add(q.id);
        assert(Number.isSafeInteger(q.points) && q.points > 0);
        assert(filled(q.explanationMn) && /[а-яөү]/i.test(q.explanationMn));
        if (q.passage !== undefined) assert(filled(q.passage));
        assert(Array.isArray(q.options) && q.options.length >= 2);
        const keys = new Set(q.options.map((o) => o.key));
        assert(
          keys.size === q.options.length &&
            keys.has(q.answer) &&
            q.options.every((o) => filled(o.key) && filled(o.text)),
        );
      }
      return { year, variant, source, keySource, rightsRef, questions };
    },
  );
}
module.exports = { validate };
async function main() {
  const papers = validate(JSON.parse(fs.readFileSync(process.argv[2], "utf8")));
  if (process.argv[3] !== "--apply")
    return console.log("Validated", papers.length);
  const { PrismaClient } = require("@prisma/client");
  const db = new PrismaClient();
  try {
    await db.$transaction(papers.map((data) => db.eshPaper.create({ data })));
  } finally {
    await db.$disconnect();
  }
}
if (require.main === module)
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
