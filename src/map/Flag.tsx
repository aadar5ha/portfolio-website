/* Nepal's flag, built with the steps of the constitution (Schedule 1) and then laid in folds.
   One unit is a third of its width; x runs from the pole, y from the lower edge upwards. */
type P = [number, number];
const X = 0.75, NOTCH = 3 - 1.5 * Math.SQRT2, F = 3 / Math.SQRT2; // the middle line of both signs, and where the two pennants meet
const L = (4 + F) / 2, M = L + ((F - L) * X) / 3, small = (X + M - 3) / Math.SQRT2, big = L - (M - small), T = M - small + small ** 2 / (2 * big); // steps 7 to 14
const edge = (points: P[], step = 0.12) => points.flatMap(([x, y], i): P[] => { const [u, v] = points[(i + 1) % points.length], n = Math.ceil(Math.hypot(u - x, v - y) / step); return Array.from({ length: n }, (_, k) => [x + ((u - x) * k) / n, y + ((v - y) * k) / n]); });
const arc = (y: number, r: number, from: number, to: number, n = 18): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [X + Math.cos(a) * r, y + Math.sin(a) * r]; });
/** Rays from one circle to the next: `n` triangles between two angles. */
const rays = (y: number, near: number, far: number, n: number, from: number, to: number): P[] => Array.from({ length: n * 2 + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / (n * 2)) * Math.PI) / 180, r = i % 2 ? far : near; return [X + Math.cos(a) * r, y + Math.sin(a) * r]; });

/** The wind: folds that grow away from the pole. `fold` is how steep the cloth is there, which decides the light. */
const phase = (x: number, y: number) => 2.7 * x - 0.35 * y + 0.5;
const wind = ([x, y]: P) => `${(x * 0.95 - 0.02 * x * Math.cos(phase(x, y))).toFixed(3)} ${(-y + 0.075 * x ** 0.8 * Math.sin(phase(x, y)) + 0.022 * x * x).toFixed(3)}`;
const cloth = (points: P[]) => `M${points.map(wind).join('L')}Z`;
const half = Math.asin((M - L) / big) * (180 / Math.PI), wide = big * Math.cos((half * Math.PI) / 180);
const CLOTH = cloth(edge([[0, 0], [3, 0], [NOTCH, F], [3, F], [0, 4]]));
const SIGNS = [cloth([...arc(M, wide, 180, 360), ...arc(L, big, 360 + half, 180 - half)]), cloth(rays(T, M - T, Math.sqrt(big ** 2 - (L - T) ** 2), 8, 0, 180).concat(arc(T, M - T, 180, 360))), cloth(rays(F / 2, small, big, 12, 0, 360))].join('');
const FOLDS = Array.from({ length: 13 }, (_, i) => { const x = i / 4, light = -Math.cos(phase(x, 2)) * Math.min(1, 0.35 + x / 2); return <stop key={i} offset={x / 3} stopColor={light > 0 ? '#fff' : '#1a0410'} stopOpacity={(Math.abs(light) * (light > 0 ? 0.2 : 0.42)).toFixed(2)} />; });

/** Stands on 0 0. */
export const Flag = () => (
  <g className="flag">
    <linearGradient id="folds" gradientUnits="userSpaceOnUse" x1="0" y1="-2" x2="2.85" y2="-1.63">{FOLDS}</linearGradient>
    <ellipse className="foot" cx="5" cy="1.5" rx="9" ry="3" />
    <path className="pole" d="M0 1V-101" /><path className="pole lit" d="M-.7 1V-101" /><circle className="knob" cy="-102" r="2" />
    <g transform="translate(1.6 -43) scale(13.5)"><path className="hem" d={CLOTH} /><path className="cloth" d={CLOTH} /><path className="signs" d={SIGNS} /><path className="shade" d={CLOTH} /></g>
  </g>
);
