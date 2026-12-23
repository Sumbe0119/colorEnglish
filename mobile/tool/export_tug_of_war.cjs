// mobile/tool/export_tug_of_war.cjs
// "Олс татах" тоглоомын асуултын сан, ботын профайл, дүрмийн тогтмолуудыг вэбээс (frontend/src/lib/tug-of-war.ts)
// mobile/assets/content/games/tug_of_war.json болгон экспортолно. Эх сурвалж нь frontend хэвээр —
// тэнд өөрчилсний дараа repo-ийн root-оос дахин ажиллуул:
//   node mobile/tool/export_tug_of_war.cjs
// BANK / TIERS_BY_DIFFICULTY нь export хийгдээгүй тул файлын төгсгөлд export нэмж sucrase-ээр хөрвүүлнэ.
const path = require('path');
const fs = require('fs');
const Module = require('module');

const repoRoot = path.resolve(__dirname, '..', '..');
const sucrase = require(require.resolve('sucrase', { paths: [repoRoot] }));

const srcFile = path.join(repoRoot, 'frontend', 'src', 'lib', 'tug-of-war.ts');
const source =
  fs.readFileSync(srcFile, 'utf8') + '\nexport const __BANK = BANK;\nexport const __TIERS = TIERS_BY_DIFFICULTY;\n';
const { code } = sucrase.transform(source, { transforms: ['typescript', 'imports'], filePath: srcFile });
const mod = new Module(srcFile, module);
mod.filename = srcFile;
mod.paths = Module._nodeModulePaths(path.dirname(srcFile));
mod._compile(code, srcFile);
const lib = mod.exports;

const bank = {};
for (const [tier, list] of Object.entries(lib.__BANK)) {
  bank[tier] = list.map(([text, options, mn]) => {
    if (!Array.isArray(options) || options.length !== 4) throw new Error(`Tier ${tier}: 4 сонголттой биш — ${text}`);
    return { text, options, mn };
  });
}

const data = {
  pullStep: lib.PULL_STEP,
  wrongLockMs: lib.WRONG_LOCK_MS,
  correctLockMs: lib.CORRECT_LOCK_MS,
  countdownMs: lib.COUNTDOWN_MS,
  questionsPerGame: lib.QUESTIONS_PER_GAME,
  pointsPerCorrect: lib.POINTS_PER_CORRECT,
  winBonus: lib.WIN_BONUS,
  durations: lib.DURATIONS,
  botLevels: lib.BOT_LEVELS,
  botNames: lib.BOT_NAMES,
  tiersByDifficulty: lib.__TIERS,
  /** Түвшин бүрийн сан — эхний сонголт нь зөв */
  bank,
};

const outDir = path.join(__dirname, '..', 'assets', 'content', 'games');
fs.mkdirSync(outDir, { recursive: true });
const file = path.join(outDir, 'tug_of_war.json');
fs.writeFileSync(file, JSON.stringify(data));
const counts = Object.entries(bank)
  .map(([t, l]) => `T${t}:${l.length}`)
  .join(' ');
console.log(`games/tug_of_war.json  ${(fs.statSync(file).size / 1024).toFixed(1)} KB  (${counts})`);
