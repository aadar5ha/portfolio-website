/* Outlines: finding them in a grid of heights, making them soft or short, and writing them as SVG paths. */
import { contours } from 'd3-contour';
import { TILT, type Pt } from '../../src/map/geography.ts';
import type { Faces } from '../../src/map/terrain.ts';

export const CELL = 5;
export const W = 1100;
export const H = 860;
export const GW = W / CELL;
export const GH = H / CELL;
export type Ring = Pt[];
export const area = (r: Ring) =>
  r.reduce((s, p, i) => {
    const q = r[(i + 1) % r.length];
    return s + p[0] * q[1] - q[0] * p[1];
  }, 0) / 2;
export const soften = (r: Ring): Ring =>
  r.flatMap((p, i) => {
    const q = r[(i + 1) % r.length];
    return [
      [p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25],
      [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75],
    ] as Pt[];
  });
export const simplify = (r: Ring, tol: number): Ring => {
  const keep = new Uint8Array(r.length);
  keep[0] = keep[r.length - 1] = 1;
  const go = (a: number, b: number) => {
    let m = 0;
    let k = -1;
    const [ax, ay] = r[a];
    const [bx, by] = r[b];
    const L = Math.hypot(bx - ax, by - ay);
    for (let i = a + 1; i < b; i++) {
      const [x, y] = r[i];
      const d =
        L < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L;
      if (d > m) {
        m = d;
        k = i;
      }
    }
    if (m > tol) {
      keep[k] = 1;
      go(a, k);
      go(k, b);
    }
  };
  go(0, r.length - 1);
  return r.filter((_, i) => keep[i]);
};
/** Evens out sharp notches: every cell becomes the mean of its neighbours, `n` cells each way. */
export const blur = (v: number[], n: number) =>
  v.map((_, k) => {
    let s = 0;
    let c = 0;
    const x = k % GW;
    const y = Math.floor(k / GW);
    for (let j = Math.max(0, y - n); j <= Math.min(GH - 1, y + n); j++)
      for (let i = Math.max(0, x - n); i <= Math.min(GW - 1, x + n); i++) {
        s += v[j * GW + i];
        c++;
      }
    return s / c;
  });
/** The outline of everything higher than `t`. */
export const outline = (values: number[], t: number, min: number): Ring[] =>
  contours()
    .size([GW, GH])
    .thresholds([t])(values)[0]
    .coordinates.flat()
    .map((ring) =>
      ring.slice(0, -1).map(([x, y]) => [(x - 0.5) * CELL - W / 2, (y - 0.5) * CELL - H / 2] as Pt),
    )
    .filter((r) => Math.abs(area(r)) > min);
export const cut = (values: number[], t: number, min: number): Ring[] =>
  outline(values, t, min).map((r) => simplify(soften(simplify(r, 1.1)), 0.35));

/* ---------- drawing: a point on the plan at height z ---------- */
export const n1 = (n: number) => Math.round(n * 10) / 10;
export const at = ([x, y]: Pt, z: number): Pt => [n1(x), n1(y * TILT - z)];
export const line = (l: readonly Pt[]) => l.map((p) => `${p[0]} ${p[1]}`).join('L');
export const shape = (rings: Ring[], z: number) =>
  rings.map((r) => `M${line(r.map((p) => at(p, z)))}Z`).join('');
/** The parts of an outline that face the viewer, sorted by how much of the light from the upper left they catch. src/map/terrain.ts draws the sides from them. */
export const faces = (rings: Ring[]): Faces => {
  const out: Faces = [[], [], []];
  let before = 0;
  const turn = Math.sign(
    area(rings.reduce((a, b) => (Math.abs(area(a)) > Math.abs(area(b)) ? a : b), rings[0])),
  );
  for (const ring of rings) {
    const n = ring.length;
    const normal = ring
      .map((p, i) => {
        const q = ring[(i + 1) % n];
        const o = ring[(i + n - 1) % n];
        return [q, o, p];
      })
      .map(([q, o]) => {
        const dx = q[0] - o[0];
        const dy = q[1] - o[1];
        const l = Math.hypot(dx, dy) || 1;
        return (-turn * -dy) / l;
      });
    const face = ring.map((p, i) => {
      const q = ring[(i + 1) % n];
      if (turn * -(q[0] - p[0]) <= 0) return -1;
      const nx = (normal[i] + normal[(i + 1) % n]) / 2;
      return nx < -0.42 ? 0 : nx > 0.42 ? 2 : 1;
    });
    const begin = Math.max(
      0,
      face.findIndex((f, i) => f !== face[(i + n - 1) % n]),
    );
    for (let i = 0; i < n;) {
      const f = face[(begin + i) % n];
      const from = i;
      while (i < n && face[(begin + i) % n] === f) i++;
      if (f >= 0) out[f].push(before + ((begin + from) % n), i - from + 1);
    }
    before += n;
  }
  return out;
};
/** A closed line that bends smoothly from the middle of one side to the middle of the next. `per` is the number of steps in one unit. SVG works out each bend from the one before, so corners sit on every second step: then every middle is exact and no error builds up. */
export const bend = (ring: Ring, per: number) => {
  const c = ring.map((p) => p.map((v) => Math.round((v * per) / 2) * 2));
  const n = c.length;
  const mid = (i: number) => [0, 1].map((k) => (c[i % n][k] + c[(i + 1) % n][k]) / 2);
  const num = (v: number) => String(v / per).replace(/^(-?)0\./, '$1.');
  let d = `M${mid(0).map(num).join(' ')}q`;
  let from = mid(0);
  const go = (to: number[]) => {
    const [a, b] = [num(to[0] - from[0]), num(to[1] - from[1])];
    return `${/[\d]$/.test(d) && a[0] !== '-' ? ' ' : ''}${a}${b[0] === '-' ? '' : ' '}${b}`;
  };
  d += go(c[1 % n]);
  for (let i = 1; i <= n; i++) {
    d += go(mid(i));
    from = mid(i);
    if (i === 1) d += 't';
  }
  return `${d}z`;
};
/** Does a point lie inside a closed shape? */
export const inside = (r: readonly Pt[], x: number, y: number) =>
  r.reduce((odd, p, i) => {
    const q = r[(i + 1) % r.length];
    return p[1] < y !== q[1] < y && x < p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) ? !odd : odd;
  }, false);
export const dot = (p: Pt) => `M${p[0]} ${p[1]}h.1`;

/** How far a point is from a line. */
export const apart = (l: readonly Pt[], x: number, y: number) =>
  Math.min(
    ...l.slice(1).map((b, i) => {
      const a = l[i];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
    }),
  );
/** A smooth line through all these points, with `n` steps from one to the next. */
export const curve = (l: readonly Pt[], n: number): Pt[] => [
  ...l.slice(1).flatMap((c, i) => {
    const b = l[i];
    const a = l[i - 1] ?? b;
    const d = l[i + 2] ?? c;
    return Array.from({ length: n }, (_, k) => {
      const t = k / n;
      return [0, 1].map(
        (v) =>
          b[v] +
          (t *
            (c[v] -
              a[v] +
              t * (2 * a[v] - 5 * b[v] + 4 * c[v] - d[v] + t * (3 * b[v] - a[v] - 3 * c[v] + d[v])))) /
            2,
      ) as unknown as Pt;
    });
  }),
  l[l.length - 1],
];
