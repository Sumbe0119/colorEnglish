// Монгол улсын цэгэн (dot-matrix) газрын зураг — server-д тооцоолж SVG болгоно, JS ачаалахгүй.
// Хил нь чимэглэлийн зорилготой хялбаршуулсан полигон (уртраг, өргөрөг), бодит хилийн нарийвчлалгүй.

type LonLat = [number, number];

const BORDER: LonLat[] = [
  [87.75, 49.17], [88.8, 49.47], [90.0, 50.0], [91.0, 50.4], [92.2, 50.8], [94.0, 50.5], [94.8, 50.05],
  [95.8, 49.95], [97.3, 49.75], [98.2, 50.4], [97.85, 51.0], [98.9, 52.05], [100.0, 51.75], [101.4, 51.45],
  [102.1, 51.25], [102.35, 50.5], [103.7, 50.1], [104.6, 50.3], [106.0, 50.3], [106.9, 50.25], [107.9, 49.95],
  [108.5, 49.3], [109.4, 49.3], [110.7, 49.15], [111.6, 49.4], [112.9, 49.55], [114.4, 50.25], [115.5, 49.8],
  [116.7, 49.85], [115.6, 47.9], [117.1, 47.8], [118.0, 48.0], [119.1, 47.7], [119.85, 46.8], [119.0, 46.6],
  [117.4, 46.6], [116.7, 46.4], [115.9, 45.7], [114.5, 45.4], [113.6, 44.8], [112.6, 44.9], [111.9, 45.1],
  [111.4, 44.4], [111.8, 43.7], [111.0, 43.4], [110.4, 42.9], [109.2, 42.5], [107.7, 42.4], [106.1, 42.0],
  [105.0, 41.6], [104.5, 41.7], [103.4, 41.9], [102.0, 42.2], [101.0, 42.5], [99.5, 42.6], [97.2, 42.8],
  [96.4, 42.7], [95.3, 44.2], [94.7, 44.4], [93.5, 45.0], [92.1, 45.1], [90.9, 45.3], [90.6, 45.7],
  [91.0, 46.6], [90.3, 47.7], [89.6, 48.0], [88.9, 48.1], [88.1, 48.6],
];

/** Тод цэгээр тэмдэглэх хотууд (Улаанбаатар эхэнд) */
const CITIES: { name: string; at: LonLat }[] = [
  { name: "Улаанбаатар", at: [106.92, 47.92] },
  { name: "Эрдэнэт", at: [104.07, 49.03] },
  { name: "Дархан", at: [105.95, 49.47] },
  { name: "Чойбалсан", at: [114.53, 48.07] },
  { name: "Ховд", at: [91.64, 48.0] },
  { name: "Мөрөн", at: [100.15, 49.64] },
  { name: "Даланзадгад", at: [104.42, 43.57] },
];

const LON0 = 87.4;
const LAT0 = 52.4;
const LON_STEP = 0.8;
const LAT_STEP = 0.55;
/** Тэгш өнцөгт проекц — 47° өргөрөгт уртрагийг шахна */
const LON_SCALE = Math.cos((47 * Math.PI) / 180);
const UNIT = 10;

function project([lon, lat]: LonLat): [number, number] {
  return [(lon - LON0) * LON_SCALE * UNIT, (LAT0 - lat) * UNIT];
}

function inside([x, y]: LonLat, poly: LonLat[]): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Тогтвортой "санамсаргүй" тоо — render бүрт ижил (hydration зөрөхгүй) */
function hash(n: number): number {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

const DOTS: { x: number; y: number; blink: number | null }[] = (() => {
  const out: { x: number; y: number; blink: number | null }[] = [];
  let i = 0;
  for (let lat = LAT0; lat >= 41.4; lat -= LAT_STEP) {
    for (let lon = LON0; lon <= 120.2; lon += LON_STEP) {
      if (!inside([lon, lat], BORDER)) continue;
      const [x, y] = project([lon, lat]);
      const r = hash(++i);
      // ~12% нь анивчина, саатал нь цэг бүрт өөр
      out.push({ x, y, blink: r < 0.12 ? Math.round(hash(i + 999) * 3200) : null });
    }
  }
  return out;
})();

const [MAX_X] = project([120.2, 0]);
const [, MAX_Y] = project([0, 41.4]);

export function MongoliaDotMap({ className }: { className?: string }) {
  return (
    <svg
      viewBox={`-4 -4 ${Math.ceil(MAX_X) + 8} ${Math.ceil(MAX_Y) + 8}`}
      className={className}
      role="img"
      aria-label="Монгол улсын газрын зураг"
    >
      {DOTS.map((d, i) =>
        d.blink === null ? (
          <circle key={i} cx={d.x} cy={d.y} r={1.7} className="fill-ink-600" />
        ) : (
          <circle
            key={i}
            cx={d.x}
            cy={d.y}
            r={1.7}
            className="animate-dot-blink fill-brand"
            style={{ animationDelay: `${d.blink}ms` }}
          />
        ),
      )}
      {CITIES.map(({ name, at }, i) => {
        const [x, y] = project(at);
        const capital = i === 0;
        return (
          <g key={name}>
            <circle
              cx={x}
              cy={y}
              r={capital ? 7 : 5}
              className={capital ? "fill-verb/30 animate-ping" : "fill-object/30 animate-ping"}
              style={{ transformBox: "fill-box", transformOrigin: "center", animationDelay: `${i * 450}ms`, animationDuration: "2.4s" }}
            />
            <circle cx={x} cy={y} r={capital ? 3.2 : 2.4} className={capital ? "fill-verb" : "fill-object"} />
          </g>
        );
      })}
    </svg>
  );
}
