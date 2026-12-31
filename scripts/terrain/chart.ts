/* The chart behind the islands: contour lines of an open country, on a tile that repeats without a seam. */
import { contours } from 'd3-contour';
import type { Pt } from '../../src/map/geography.ts';
import { area, bend, simplify } from './outlines.ts';
import { rnd, startAt } from './random.ts';

const TILE = 1600;
const STEP = 20;
const PAD = 12;
const SIDE = TILE / STEP + PAD * 2;
const corner: Record<string, number> = {};
const wave = (x: number, y: number, n: number) => {
  const u = (x / TILE) * n;
  const v = (y / TILE) * n;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const f = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const a = f(u - i);
  const b = f(v - j);
  const c = (p: number, q: number) => {
    const t = (corner[`${n} ${(p + n) % n} ${(q + n) % n}`] ??= rnd() * Math.PI * 2);
    return Math.cos(t) * (u - p) + Math.sin(t) * (v - q);
  };
  return (c(i, j) * (1 - a) + c(i + 1, j) * a) * (1 - b) + (c(i, j + 1) * (1 - a) + c(i + 1, j + 1) * a) * b;
};

/** The chart as an SVG file. */
export const drawChart = () => {
  startAt(1663057821); // the background stays as it is, whatever happens on the islands
  const country = Array.from({ length: SIDE * SIDE }, (_, k) => {
    const x = ((k % SIDE) - PAD + 0.5) * STEP;
    const y = (Math.floor(k / SIDE) - PAD + 0.5) * STEP;
    return wave(x, y, 5) + wave(x, y, 10) * 0.35;
  });
  const lines = ['', '']; // thin ones, and every fifth one a little stronger
  for (let i = 0; i < 18; i++)
    lines[+(i % 5 === 2)] += contours()
      .size([SIDE, SIDE])
      .thresholds([-0.6 + i * 0.07])(country)[0]
      .coordinates.flat()
      .map((ring) =>
        simplify(
          ring.slice(0, -1).map(([x, y]) => [(x - PAD) * STEP, (y - PAD) * STEP] as Pt),
          2.6,
        ),
      )
      .filter(
        (r) =>
          r.length > 5 &&
          Math.abs(area(r)) > 9000 &&
          r.some(([x, y]) => x > 0 && x < TILE && y > 0 && y < TILE),
      )
      .map((r) => bend(r, 1))
      .join('');
  // One grey for both themes: it darkens the light chart and lightens the dark one.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}" fill="none" stroke="#748785"><path stroke-opacity=".27" d="${lines[0]}"/><path stroke-opacity=".45" stroke-width="1.4" d="${lines[1]}"/></svg>`;
};
