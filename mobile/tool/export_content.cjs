// mobile/tool/export_content.cjs
// Вэбийн (frontend/src/lib) статик контентыг mobile/assets/content/*.json болгон экспортолно.
// Контентын эх сурвалж нь frontend хэвээр — тэнд өөрчилсний дараа энэ скриптийг дахин ажиллуул:
//   node mobile/tool/export_content.cjs
// TypeScript-ийг repo-ийн root node_modules дахь sucrase-ээр шууд уншина (build хэрэггүй).
const path = require('path');
const fs = require('fs');

const repoRoot = path.resolve(__dirname, '..', '..');
require(require.resolve('sucrase/register', { paths: [repoRoot] }));

const lib = path.join(repoRoot, 'frontend', 'src', 'lib');
const outDir = path.join(__dirname, '..', 'assets', 'content');
fs.mkdirSync(path.join(outDir, 'grammar'), { recursive: true });

function write(rel, data) {
  const file = path.join(outDir, rel);
  fs.writeFileSync(file, JSON.stringify(data));
  console.log(`${rel}  ${(fs.statSync(file).size / 1024).toFixed(1)} KB`);
}

// --- Суралцах арга барил + MBTI судалгаа ---
const ls = require(path.join(lib, 'learning-style.ts'));
const mbti = require(path.join(lib, 'mbti.ts'));
write('surveys.json', {
  learningStyle: {
    styles: ls.LEARNING_STYLES,
    labels: ls.LEARNING_STYLE_LABELS,
    questions: ls.LEARNING_STYLE_QUESTIONS,
    tips: ls.LEARNING_STYLE_TIPS,
    features: ls.LEARNING_STYLE_FEATURES,
  },
  mbti: {
    letters: mbti.MBTI_LETTERS,
    dimensions: mbti.MBTI_DIMENSIONS,
    letterLabels: mbti.MBTI_LETTER_LABELS,
    questions: mbti.MBTI_QUESTIONS,
    types: mbti.MBTI_TYPES,
    letterTips: mbti.MBTI_LETTER_TIPS,
  },
});

// --- Дүрмийн хичээлүүд (A1–C1) ---
const LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1'];
const index = [];
for (const level of LEVELS) {
  const mod = require(path.join(lib, 'grammar', level, 'index.ts'));
  const rules = mod[`${level.toUpperCase()}_RULES`];
  if (!Array.isArray(rules)) throw new Error(`${level}: ${level.toUpperCase()}_RULES олдсонгүй`);
  write(`grammar/${level}.json`, rules);
  index.push({
    level,
    rules: rules.map((r) => ({ id: r.id, title: r.title, titleMn: r.titleMn, quizCount: r.quiz.length })),
  });
}
write('grammar/index.json', index);

// --- Тоглоомуудын контент (скрипт тус бүрийг тусад нь ч ажиллуулж болно) ---
for (const script of ['export_sentence_builder', 'export_type_rush', 'export_tug_of_war']) {
  require(path.join(__dirname, `${script}.cjs`));
}
