// mobile/tool/export_type_rush.cjs
// "Бичих уралдаан"-ы статик өгөгдлийг (frontend/src/lib/type-rush.ts) mobile/assets/content/games/type_rush.json болгоно:
// түвшний тохиргоо, цагийн хязгаар, машинууд, ботын нэрс, өгүүлбэрийн сан (A1/A2/B1 дүрмийн жишээнүүдээс).
// Өгүүлбэрийн санг вэбийн getPools()-оор яг адилхан гаргана — type-rush.ts-ийг sucrase-ээр хөрвүүлж,
// дотоод getPools / FALLBACK_SENTENCES-ийг түр export хийж уншина (логикийг давхар бичихгүй).
//   node mobile/tool/export_type_rush.cjs   (repo-ийн root-оос)
const path = require('path');
const fs = require('fs');
const Module = require('module');

const repoRoot = path.resolve(__dirname, '..', '..');
require(require.resolve('sucrase/register', { paths: [repoRoot] }));
const { transform } = require(require.resolve('sucrase', { paths: [repoRoot] }));

const src = path.join(repoRoot, 'frontend', 'src');

// '@/…' alias → frontend/src/…
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request.startsWith('@/')) request = path.join(src, request.slice(2));
  return origResolve.call(this, request, ...rest);
};

const file = path.join(src, 'lib', 'type-rush.ts');
const code =
  fs.readFileSync(file, 'utf8') + '\nexport { getPools as __getPools, FALLBACK_SENTENCES as __FALLBACK_SENTENCES };\n';
const compiled = transform(code, { transforms: ['typescript', 'imports'], filePath: file }).code;
const mod = new Module(file, module);
mod.filename = file;
mod.paths = Module._nodeModulePaths(path.dirname(file));
mod._compile(compiled, file);
const tr = mod.exports;

const pools = tr.__getPools();
const data = {
  levels: tr.RACE_LEVELS,
  timeLimits: tr.TIME_LIMITS,
  cars: tr.RACE_CARS,
  botNames: tr.BOT_NAMES,
  lanes: tr.LANES,
  customTextMin: tr.CUSTOM_TEXT_MIN,
  customTextMax: tr.CUSTOM_TEXT_MAX,
  fallbackSentences: tr.__FALLBACK_SENTENCES,
  pools,
};

const outDir = path.join(__dirname, '..', 'assets', 'content', 'games');
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, 'type_rush.json');
fs.writeFileSync(out, JSON.stringify(data));
console.log(
  `games/type_rush.json  ${(fs.statSync(out).size / 1024).toFixed(1)} KB  ` +
    Object.entries(pools)
      .map(([k, v]) => `${k}:${v.length}`)
      .join(' '),
);
