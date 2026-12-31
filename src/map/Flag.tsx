/* Nepal's flag, built with the steps of the constitution (Schedule 1) and then folded into flat facets, the way the land is cut.
   One unit is a third of its width; x runs from the pole, y from the lower edge upwards. */
type P = [number, number];
const X = 0.75;
const NOTCH = 3 - 1.5 * Math.SQRT2;
const F = 3 / Math.SQRT2; // the middle line of both signs, and where the two pennants meet
const L = (4 + F) / 2;
const M = L + ((F - L) * X) / 3;
const small = (X + M - 3) / Math.SQRT2;
const big = L - (M - small);
const T = M - small + small ** 2 / (2 * big); // steps 7 to 14
const edge = (points: P[], step = 0.12) =>
  points.flatMap(([x, y], i): P[] => {
    const [u, v] = points[(i + 1) % points.length];
    const n = Math.ceil(Math.hypot(u - x, v - y) / step);
    return Array.from({ length: n }, (_, k) => [x + ((u - x) * k) / n, y + ((v - y) * k) / n]);
  });
const arc = (y: number, r: number, from: number, to: number, n = 18): P[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [X + Math.cos(a) * r, y + Math.sin(a) * r];
  });
/** Rays from one circle to the next: `n` triangles between two angles. */
const rays = (y: number, near: number, far: number, n: number, from: number, to: number): P[] =>
  Array.from({ length: n * 2 + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / (n * 2)) * Math.PI) / 180;
    const r = i % 2 ? far : near;
    return [X + Math.cos(a) * r, y + Math.sin(a) * r];
  });

/** The folds: straight creases, from the pole outwards, as [x, how far the cloth sinks there, how light the facet after it is]. */
const CREASES = [
  [0, 0, 0.1],
  [0.42, -0.07, -0.16],
  [1.2, 0.12, 0.06],
  [1.95, 0.05, -0.24],
  [2.5, 0.24, 0.02],
  [3, 0.27, 0],
];
const wind = ([x, y]: P) => {
  const i = Math.max(0, CREASES.findIndex(([c]) => c >= x) - 1);
  const [a, from] = CREASES[i];
  const [b, to] = CREASES[i + 1];
  return `${(x * 0.95).toFixed(3)} ${(-y + from + ((to - from) * (x - a)) / (b - a)).toFixed(3)}`;
};
const cloth = (points: P[]) => `M${points.map(wind).join('L')}Z`;
const half = Math.asin((M - L) / big) * (180 / Math.PI);
const wide = big * Math.cos((half * Math.PI) / 180);
const CLOTH = cloth(
  edge([
    [0, 0],
    [3, 0],
    [NOTCH, F],
    [3, F],
    [0, 4],
  ]),
);
const SIGNS = [
  cloth([...arc(M, wide, 180, 360), ...arc(L, big, 360 + half, 180 - half)]),
  cloth(rays(T, M - T, Math.sqrt(big ** 2 - (L - T) ** 2), 8, 0, 180).concat(arc(T, M - T, 180, 360))),
  cloth(rays(F / 2, small, big, 12, 0, 360)),
].join('');
const FOLDS = CREASES.slice(0, -1).flatMap(([x, , light], i) =>
  [x, CREASES[i + 1][0]].map((at, k) => (
    <stop
      key={i * 2 + k}
      offset={at / 3}
      stopColor={light > 0 ? '#fff' : '#12212a'}
      stopOpacity={Math.abs(light)}
    />
  )),
);

/** Stands on 0 0. */
export const Flag = () => (
  <g className="flag">
    <linearGradient id="folds" gradientUnits="userSpaceOnUse" x1="0" x2="2.85" y1="0" y2="0">
      {FOLDS}
    </linearGradient>
    <ellipse className="foot" cx="3" cy="1" rx="5.5" ry="2" />
    <path className="pole" d="M0 .5V-61" />
    <g transform="translate(.7 -28) scale(8)">
      <path className="hem" d={CLOTH} />
      <path className="cloth" d={CLOTH} />
      <path className="signs" d={SIGNS} />
      <path className="shade" d={CLOTH} />
    </g>
  </g>
);
