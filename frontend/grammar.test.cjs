const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');
function load(file) {
  const code = ts.transpile(fs.readFileSync(file + '.ts', 'utf8'), {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020,
  });
  const exports = {};
  new Function('exports', 'require', code)(exports, id => load(path.resolve(path.dirname(file), id)));
  return exports;
}
const dir = path.join(__dirname, 'src/lib/grammar');
const { completedSentence, scoreByRule, buildFullSet, pickQuickSet } = load(path.join(dir, 'quiz-utils'));
const ids = new Set();
const prompts = new Map();
const sentences = new Map();
const explanations = new Set();
function unique(bank, value, id) {
  const key = value.normalize('NFKC').toLowerCase()
    .replace(/\s*\([^()]*\)\s*$/u, '')
    .replace(/[^\p{L}\p{N}_]/gu, '');
  assert.ok(key && !bank.has(key), id + ' duplicates ' + bank.get(key) + ' — ' + value);
  bank.set(key, id);
}
for (const [level, count] of Object.entries({ a1: 24, a2: 22, b1: 21 })) {
  const rules = load(path.join(dir, level, 'index'))[level.toUpperCase() + '_RULES'];
  assert.equal(rules.length, count);
  assert.equal(pickQuickSet(rules).length, count);
  rules.forEach((rule, i) => {
    assert.equal(rule.id, i + 1);
    assert.ok(rule.selfCheck.answer && rule.selfCheck.prompt && rule.summary);
    assert.equal(rule.quiz.length, 10);
    assert.equal(new Set(rule.quiz.map(q => q.question)).size, 10);
    for (const q of rule.quiz) {
      assert.ok(!ids.has(q.id), q.id);
      ids.add(q.id);
      assert.equal(q.ruleId, rule.id);
      assert.ok(q.explanation && q.answer && q.options.includes(q.answer), q.id);
      assert.equal(new Set(q.options).size, 4, q.id);
      assert.equal(q.options.length, 4, q.id);
      assert.ok(q.options.every(option => option.trim() === option && option.length), q.id);
      assert.match(q.explanation, /[А-Яа-яӨөҮү]/, q.id);
      unique(prompts, q.question, q.id);
      assert.equal(q.question.split('___').length, q.kind === 'fill' ? 2 : 1, q.id);
      assert.ok(!explanations.has(q.explanation), q.id);
      explanations.add(q.explanation);
      const completed = completedSentence(q);
      assert.doesNotMatch(completed, /[А-Яа-яӨөҮү]|___/u, q.id);
      if (q.answer === "—") assert.ok(!completed.includes("—"), q.id);
      unique(sentences, completed, q.id);
      assert.doesNotMatch(completed, /(?:^|[.!?] )[a-z]/, q.id + ' ' + completed);
    }
  });
  const all = buildFullSet(rules);
  const answers = Object.fromEntries(all.map(q => [q.id, q.answer]));
  const scores = scoreByRule(all, answers);
  assert.equal(scores.length, count);
  assert.ok(scores.every(s => s.correct === 10 && s.total === 10));
  for (const expected of [0, 7, 8]) {
    const mixed = {};
    for (const rule of rules) {
      rule.quiz.forEach((q, index) => {
        mixed[q.id] = index < expected ? q.answer : q.options.find(option => option !== q.answer);
      });
    }
    assert.ok(scoreByRule(all, mixed).every(s => s.correct === expected && s.total === 10));
  }
  console.log(level, count, all.length);
}
