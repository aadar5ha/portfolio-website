/* Draws the generated layers of the map from src/map/geography.ts.  Run: npm run terrain */
import { writeFileSync } from 'node:fs';
import { contours } from 'd3-contour';
import * as G from '../src/map/geography.ts';
import { sample, type Pt } from '../src/map/geometry.ts';

const W = 2000, H = 1250; // extent of the islands' flat plans
let seed = 20;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const between = (a: number, b: number) => a + (b - a) * rnd();
const r = (n: number) => String(Math.round(n * 10) / 10);
const r0 = (n: number) => String(Math.round(n));

/* ---------- noise ---------- */
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), f = (t: number) => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi);
  return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v;
};
const fbm = (x: number, y: number) => (noise(x, y) * 4 + noise(x * 2.1 + 9, y * 2.1) * 2 + noise(x * 4.3, y * 4.3 + 5)) / 7 - 0.5;

/* ---------- shapes and distances ---------- */
const near = (x: number, y: number, lines: readonly (readonly Pt[])[]) => {
  let m = 1e9;
  for (const l of lines) for (const p of l) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < m) m = d; }
  return Math.sqrt(m);
};
const inPoly = (x: number, y: number, p: readonly Pt[]) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
};
/** An irregular coastline around an oval. */
const coastOf = (cx: number, cy: number, rx: number, ry: number, sd: number, rough: number): Pt[] => {
  const n = Math.max(28, Math.round((rx + ry) / 3));
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
    const w = Math.sin(a * 3 + sd) * 0.5 + Math.sin(a * 5 + sd * 2.3) * 0.4 + Math.sin(a * 8 + sd * 4.1) * 0.28 + (noise(c * 5 + sd, q * 5 + 40) - 0.5) * 1.1;
    const box = 1 / (Math.abs(c) ** 2.5 + Math.abs(q) ** 2.5) ** (1 / 2.5), k = box * (1 + w * rough);
    return [cx + c * rx * k, cy + q * ry * k] as Pt;
  });
};
const coasts = G.ISLANDS.map((i) => coastOf(i.centre[0], i.centre[1], i.radius[0], i.radius[1], i.seed, i.rough));
const T = G.TILT;
const layouts = Object.entries(G.LAYOUTS) as [G.LayoutName, G.Layout][];
/** The pathway of every layout, brought back onto each island's flat plan so nothing is planted on it. */
const routesOn = (i: number) => layouts.flatMap(([, l]) => [i - 1, i].filter((k) => k >= 0 && k < 5).map((k) => sample(G.pathway(l, k), 9).map(([x, y]) =>
  [(x - l.islands[i].x) / l.islands[i].s + G.ISLANDS[i].centre[0], (y - l.islands[i].y) / l.islands[i].s / T + G.ISLANDS[i].centre[1]] as Pt)));

const CELL = 8, GW = W / CELL + 5, GH = H / CELL + 6;
const grid = (f: (x: number, y: number) => number) => {
  const v: number[] = [];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) v.push(f((i - 2) * CELL, (j - 2) * CELL));
  return v;
};

const simplify = (ring: number[][], tol: number): number[][] => {
  const keep = new Uint8Array(ring.length); keep[0] = keep[ring.length - 1] = 1;
  const go = (a: number, b: number) => {
    let m = 0, k = -1; const [ax, ay] = ring[a], [bx, by] = ring[b], L = Math.hypot(bx - ax, by - ay);
    for (let i = a + 1; i < b; i++) {
      const [x, y] = ring[i];
      const d = L < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L;
      if (d > m) { m = d; k = i; }
    }
    if (m > tol) { keep[k] = 1; go(a, k); go(k, b); }
  };
  go(0, ring.length - 1);
  return ring.filter((_, i) => keep[i]);
};
/** Closed ring to a smooth path through edge midpoints. */
const ringPath = (ring: number[][]) => {
  const p = simplify(ring, 0.9).slice(0, -1);
  if (p.length < 4) return '';
  const mid = (a: number[], b: number[]) => `${r0((a[0] + b[0]) / 2)} ${r0((a[1] + b[1]) / 2)}`;
  let d = `M${mid(p[p.length - 1], p[0])}`;
  p.forEach((q, i) => { d += `Q${r0(q[0])} ${r0(q[1])} ${mid(q, p[(i + 1) % p.length])}`; });
  return d + 'Z';
};
const area = (ring: number[][]) => Math.abs(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const isoPath = (values: number[], t: number, min: number) => {
  const [c] = contours().size([GW, GH]).thresholds([t])(values);
  return c.coordinates.flatMap((poly) => poly.map((ring) => ring.map(([x, y]) => [(x - 2.5) * CELL, (y - 2.5) * CELL])))
    .filter((ring) => area(ring) > min).map(ringPath).join('');
};
const coastPath = (c: Pt[]) => ringPath([...c, c[0]] as unknown as number[][]);

/* ---------- the hanging rock under an island, as shaded facets ---------- */
const cliff = (coast: Pt[], cx: number, cy: number, depth: number, sd: number) => {
  const c = coast.map(([x, y]) => [x, cy + (y - cy) * T] as Pt), xs = c.map((p) => p[0]), xl = Math.min(...xs), xr = Math.max(...xs);
  const front = (x: number) => { let m = -1e9; c.forEach((p, i) => { const q = c[(i + 1) % c.length]; if ((p[0] <= x) !== (q[0] <= x)) m = Math.max(m, p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0])); }); return m; };
  const n = Math.max(7, Math.round((xr - xl) / 27)), rows = [0, 0.13, 0.36, 0.62, 1], R = (xr - xl) / 2, mid = (xl + xr) / 2;
  const v = rows.map((t, j) => Array.from({ length: n + 1 }, (_, i): Pt => {
    const x = mid - (R - 0.5) * Math.cos((Math.PI * i) / n) * 0.55 - (R - 0.5) * (1 - (2 * i) / n) * 0.45, u = (x - mid) / R, top = front(x), body = Math.max(0, 1 - Math.abs(u) ** 2.3) ** 0.75;
    if (!j) return [x, top];
    const spike = j === 4 ? 0.62 + 0.62 * hash(i * 3 + sd, 7) * (i % 2 ? 1 : 0.55) : 1, jit = i > 0 && i < n ? 1 : 0;
    return [mid + (x - mid) * (1 - 0.3 * t ** 1.4) + jit * (hash(i + sd, j) - 0.5) * Math.min(17, 9 * body + 24 * body ** 3), top * (1 - t * 0.35) + front(mid) * t * 0.35 + depth * body * t * spike + jit * (hash(j + sd, i) - 0.5) * 8 * t * body];
  }));
  const shades = ['', '', '', '', '', ''];
  const tri = (a: Pt, b: Pt, q: Pt, row: number, i: number) => {
    // Light falls from the upper left: facets darken to the right and downwards.
    const u = (a[0] + b[0] + q[0]) / 3, k = Math.round(1.1 + ((u - mid) / R) * 1.5 + row * 0.55 + (hash(i * 5 + sd, row * 11 + a[0]) - 0.5) * 2.6);
    shades[Math.max(0, Math.min(5, k))] += `M${r(a[0])} ${r(a[1])}L${r(b[0])} ${r(b[1])}L${r(q[0])} ${r(q[1])}Z`;
  };
  for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) {
    const [a, b, q, e] = [v[j][i], v[j][i + 1], v[j + 1][i + 1], v[j + 1][i]];
    if ((i + j) % 2) { tri(a, b, q, j, i); tri(a, q, e, j, i + 0.5); } else { tri(a, b, e, j, i); tri(b, q, e, j, i + 0.5); }
  }
  const line = (l: Pt[]) => l.map((q) => `${r(q[0])} ${r(q[1])}`).join('L');
  const lip = v[0].map(([x, y], i): Pt => [x, y + (i === 0 || i === n ? 0 : 7 + 9 * hash(i, sd))]);
  return { shades, back: `M${line([v[0][0], v[1][0], v[2][0], v[3][0], ...v[4], v[3][n], v[2][n], v[1][n], v[0][n], [mid, cy]])}Z`, outline: `M${line([v[0][0], v[1][0], v[2][0], v[3][0], ...v[4], v[3][n], v[2][n], v[1][n], v[0][n]])}`, lip: `M${line(v[0])}L${line([...lip].reverse())}Z`, bottom: Math.max(...v[4].map((q) => q[1])) };
};

const island = (I: G.Island, coast: Pt[], index: number) => {
const routeLines = routesOn(index), up = (y: number) => I.centre[1] + (y - I.centre[1]) * T; // plan to tilted
const riverLines = I.rivers.map((v) => sample(v.pts, 9)), roadLines = I.roads.map((l) => sample(l, 9)), trailLines = I.trails.map((l) => sample(l, 9));
const wide = 90, box = [I.centre[0] - I.radius[0] - wide, I.centre[1] - I.radius[1] - wide, I.centre[0] + I.radius[0] + wide, I.centre[1] + I.radius[1] + wide];
const inBox = (x: number, y: number) => x > box[0] && x < box[2] && y > box[1] && y < box[3];
const inland = (x: number, y: number) => (inBox(x, y) && inPoly(x, y, coast) ? near(x, y, [coast]) : 0);
const inPeak = (x: number, y: number, pad = 0) => I.peaks.some(([px, py, w, h]) => { const t = (y - (py - h)) / h; return t > 0 && t < 1.04 && Math.abs(x - px) < (w / 2) * t + pad; });
const inPond = (x: number, y: number, pad: number) => I.ponds.some((p) => ((x - p.x) / (p.rx + pad)) ** 2 + ((y - p.y) / (p.ry + pad)) ** 2 < 1);
const height = (x: number, y: number) => {
  const d = inland(x, y); if (!d) return 0;
  let h = I.relief * Math.min(1, d / 130) ** 0.8 + 0.06 + fbm(x / 120, y / 120) * 0.2 + fbm(x / 45, y / 45) * 0.05;
  for (const k of I.hills) h += k.h * Math.exp(-((x - k.x) ** 2 + (y - k.y) ** 2) / (k.r * k.r));
  if (riverLines.length) h -= 0.13 * Math.exp(-((near(x, y, riverLines) / 48) ** 2));
  return Math.max(0.01, h * Math.min(1, d / 22));
};
const field = grid(height);
const tints = [0.16, 0.27, 0.39, 0.53, 0.7].map((t) => isoPath(field, t, 500));
const contourLines = Array.from({ length: 16 }, (_, i) => ({ major: i % 4 === 1, d: isoPath(field, 0.11 + i * 0.055, 350) })).filter((c) => c.d);

/* ---------- hachures ---------- */
let hachures = '', stipple = '';
for (let y = Math.max(0, box[1]); y < box[3]; y += 12) for (let x = box[0]; x < box[2]; x += 12) {
  const px = x + between(-6, 6), py = y + between(-6, 6);
  const gx = (height(px + 6, py) - height(px - 6, py)) / 12, gy = (height(px, py + 6) - height(px, py - 6)) / 12;
  const g = Math.hypot(gx, gy);
  if (inPeak(px, up(py), 4) || inland(px, py) < 7 || inPond(px, py, 6)) continue;
  if (near(px, py, riverLines) < 16 || near(px, py, routeLines) < 9 || near(px, py, roadLines) < 9) continue;
  if (g > 0.0033) {
    const L = Math.min(15, 4 + (g - 0.0033) * 3200), ux = -gx / g, uy = -gy / g;
    hachures += `M${r(px)} ${r(py)}l${r(ux * L)} ${r(uy * L)}`;
  } else if (g < 0.0028 && height(px, py) < 0.3 && rnd() < (I.biome === 'shore' ? 0.8 : 0.3)) {
    stipple += `M${r(px)} ${r(py)}h.1`;
  }
}

/* ---------- rivers ---------- */
const rivers = I.rivers.map((v, k) => {
  const line = riverLines[k], left: Pt[] = [], right: Pt[] = [];
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = (v.w[0] + (v.w[1] - v.w[0]) * (i / line.length)) / 2 * (0.88 + 0.3 * noise(i / 4, k * 7)), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    left.push([p[0] + nx * w, p[1] + ny * w]); right.push([p[0] - nx * w, p[1] - ny * w]);
  });
  const seg = (q: Pt[]) => q.map((p) => `${r(p[0])} ${r(p[1])}`).join('L');
  return { fill: `M${seg(left)}L${seg([...right].reverse())}Z`, banks: `M${seg(left)}M${seg(right)}` };
});

/* ---------- bridges, wherever a way crosses water ---------- */
const bridges: { x: number; y: number; a: number; s: number }[] = [];
for (const line of [...roadLines, ...trailLines]) for (let i = 1; i < line.length; i++)
  riverLines.forEach((rv, k) => {
    for (let j = 1; j < rv.length; j++) {
      const [a, b, c, d] = [line[i - 1], line[i], rv[j - 1], rv[j]];
      const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (!den) continue;
      const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den;
      if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      const w = I.rivers[k].w, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      if (bridges.some((q) => Math.hypot(q.x - x, q.y - y) < 18)) continue;
      if (!inland(x, y)) continue;
      bridges.push({ x: Math.round(x), y: Math.round(y), a: Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) * 57.3), s: Math.round(w[0] + (w[1] - w[0]) * (j / rv.length) + 12) });
    }
  });

/* ---------- forests ---------- */
const mx = I.marker[0], my = up(I.marker[1]), lx = mx + I.landmark.dx, ly = my + I.landmark.dy;
const clear = (x: number, y: number, pad: number) =>
  inland(x, y) > 11 && near(x, y, riverLines) > 12 + pad && near(x, y, routeLines) > 11 + pad && near(x, y, roadLines) > 9 + pad && near(x, y, trailLines) > 5 + pad && !inPond(x, y, 12) &&
  !(Math.abs(mx - x) < 128 && up(y) > my - 30 && up(y) < my + 96) && !(Math.abs(lx - x) < 68 * I.landmark.s && up(y) > ly - 70 * I.landmark.s && up(y) < ly + 26) &&
  !I.settlements.some((q) => Math.abs(q.x - x) < 42 && Math.abs(q.y - 8 - y) < 30) && !I.fields.some((f) => Math.abs(f.x - x) < f.cols * 15 + 10 && Math.abs(f.y - y) < f.rows * 10 + 14) &&
  !I.labels.some((l) => Math.abs(l.x - x) < l.text.length * 6 + 6 && y > l.y - 16 && y < l.y + 48) && !I.viewpoints.some((v) => Math.abs(v.x + 22 - x) < 46 && y > v.y - 16 && y < v.y + 42) &&
  !I.spots.some((q) => Math.abs(q.x + 14 - x) < 30 && Math.abs(q.y + 4 - y) < 17) && !inPeak(x, up(y), 6);
const wood = (x: number, y: number) => {
  let v = 0; for (const f of I.woods) v += Math.exp(-(((x - f.x) / f.rx) ** 2 + ((y - f.y) / f.ry) ** 2) * 1.1);
  return v + fbm(x / 45, y / 45) * 0.5;
};
const woodField = grid((x, y) => { const d = inland(x, y); return d ? wood(x, y) * Math.min(1, d / 14) : 0; });
const forestFloor = isoPath(woodField, 0.4, 1200);
const trees: [number, number, number, number][] = [];
for (let n = 0; n < 5000 && trees.length < 150; n++) {
  const x = between(box[0], box[2]), y = between(box[1], box[3]), v = wood(x, y);
  const lone = v < 0.4 && rnd() < 0.03 && I.biome !== 'alpine';
  if ((v < 0.46 && !lone) || !clear(x, y, 6)) continue;
  if (trees.some((t) => Math.hypot(t[0] - x, (t[1] - y) * 1.1) < 16)) continue;
  const conifer = rnd() < I.conifer ? 1 : 0;
  trees.push([Math.round(x), Math.round(up(y)), Math.round(between(0.82, 1.18) * 100) / 100, conifer]);
}
trees.sort((a, b) => a[1] - b[1]);

/* ---------- mountains ---------- */
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const jag = (a: Pt, b: Pt, n: number, amp: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => {
  const p = lerp(a, b, i / n); return i === 0 || i === n ? p : [p[0] + between(-amp, amp), p[1] + between(-amp, amp) * 0.7];
});
const at = (l: Pt[], t: number): Pt => { const f = Math.min(l.length - 1.001, Math.max(0, t) * (l.length - 1)), i = Math.floor(f); return lerp(l[i], l[i + 1], f - i); };
const P = (l: Pt[]) => l.map((p) => `${r(p[0])} ${r(p[1])}`).join('L');
const peaks = [...I.peaks].sort((a, b) => a[1] - b[1]).map(([x, base, w, h]) => {
  const y = up(base);
  const top: Pt = [x + (h > 200 ? 0 : between(-0.05, 0.05) * w), y - h], n = Math.round(6 + w / 50), amp = w * 0.018;
  const L = jag(top, [x - w / 2, y], n, amp), R = jag(top, [x + w / 2, y], n, amp), ridge = jag(top, [x + w * 0.07, y + 4], n, amp * 2.1);
  // Rocky spurs coming off each side of the ridge, then engraver's hatching on the lee side.
  let ink = '', hatch = '';
  const lines = Math.round(h / 5.2);
  for (let i = 2; i < lines; i++) {
    const t = i / lines, a = at(ridge, t), b = at(R, Math.min(1, t + 0.1)), f = between(0.45, 0.92), e = lerp(a, b, f);
    hatch += `M${P([a, [e[0], e[1] + h * 0.05]])}`;
  }
  for (const t of [0.42, 0.62, 0.8]) {
    const a = at(ridge, t), b = at(L, Math.min(1, t + 0.16)); ink += `M${P(jag(a, lerp(a, b, between(0.4, 0.66)), 3, amp * 0.8))}`;
  }
  for (let i = 0; i < h / 13; i++) {
    const t = between(0.45, 0.95), a = lerp(at(L, t), at(ridge, t), between(0.1, 0.8)); ink += `M${P([a, [a[0] - w * 0.02, a[1] + h * between(0.04, 0.08)]])}`;
  }
  const s = 0.34, zig = (A: Pt, B: Pt, k: number): Pt[] => Array.from({ length: k + 1 }, (_, i) => { const p = lerp(A, B, i / k); return [p[0], p[1] + (i % 2 ? 1 : -1) * h * between(0.02, 0.07)]; });
  const upto = (l: Pt[], t: number) => { const k = Math.floor(t * (l.length - 1)); return [...l.slice(0, k + 1), at(l, t)]; };
  const snowL = [...upto(L, s), ...zig(at(L, s), at(ridge, s), 4), ...upto(ridge, s).reverse()];
  const snowR = [...upto(R, s * 0.9), ...zig(at(R, s * 0.9), at(ridge, s), 4), ...upto(ridge, s).reverse()];
  return { b: y, h, body: `M${P([...L].reverse())}L${P(R)}L${r(x)} ${r(y + 10)}Z`, shade: `M${P(R)}L${P([...ridge].reverse())}Z`,
    snowL: `M${P(snowL)}Z`, snowR: `M${P(snowR)}Z`, line: `M${P([...L].reverse())}L${P(R.slice(1))}`, ridge: `M${P(ridge)}`, ink, hatch };
});

/* ---------- fields ---------- */
const parcels = I.fields.flatMap((f) => {
  const out: { d: string; c: number; furrows: string }[] = [], ca = Math.cos(f.a / 57.3), sa = Math.sin(f.a / 57.3);
  const node = (i: number, j: number): Pt => { const u = (i - f.cols / 2) * 27 + (hash(i + f.x, j) - 0.5) * 9, v = (j - f.rows / 2) * 17 + (hash(i, j + f.y) - 0.5) * 6; return [f.x + u * ca - v * sa, f.y + u * sa + v * ca]; };
  for (let i = 0; i < f.cols; i++) for (let j = 0; j < f.rows; j++) {
    if (rnd() < 0.1) continue;
    const q = [node(i, j), node(i + 1, j), node(i + 1, j + 1), node(i, j + 1)];
    if (q.some(([x, y]) => near(x, y, roadLines) < 9 || near(x, y, riverLines) < 12 || inland(x, y) < 6)) continue;
    let furrows = ''; for (let k = 1; k < 5; k++) furrows += (i + j) % 2 ? `M${P([lerp(q[0], q[1], k / 5), lerp(q[3], q[2], k / 5)])}` : `M${P([lerp(q[0], q[3], k / 5), lerp(q[1], q[2], k / 5)])}`;
    out.push({ d: `M${P(q)}Z`, c: Math.floor(rnd() * 3), furrows });
  }
  return out;
});

/* rivers run off the front edge as waterfalls */
const falls = riverLines.flatMap((l, k) => {
  const i = l.findIndex((q, j) => j > 0 && inPoly(l[j - 1][0], l[j - 1][1], coast) && !inPoly(q[0], q[1], coast));
  if (i < 1 || l[i][1] < I.centre[1] + 20) return [];
  const w = I.rivers[k].w[1] * 0.95, x = (l[i][0] + l[i - 1][0]) / 2, y = up((l[i][1] + l[i - 1][1]) / 2) - 2, L = I.depth * 0.95;
  return [{ d: `M${r(x - w / 2)} ${r(y)}Q${r(x)} ${r(y - 4)} ${r(x + w / 2)} ${r(y)}L${r(x + w * 0.85)} ${r(y + L)}H${r(x - w * 0.85)}Z`, streaks: [-0.25, 0.05, 0.3].map((f) => `M${r(x + f * w)} ${r(y + 6)}L${r(x + f * w * 1.7)} ${r(y + L * (0.55 + f))}`).join('') }];
});
const rock = cliff(coast, I.centre[0], I.centre[1], I.depth, I.seed);
return { coast: coastPath(coast), rock, falls, tints, contourLines, hachures, stipple, rivers, bridges, forestFloor, trees, peaks, parcels };
};

const islands = G.ISLANDS.map((I, k) => island(I, coasts[k], k));

const legs: Record<G.LayoutName, string[]> = { wide: [], tall: [] };
/** The dashed pathway follows the sag of its bridge. */
const joinLeg = (line: Pt[], wet: Pt[], sag: Pt[]) => `M${line.map((q) => { const i = wet.indexOf(q); const p = i < 0 ? q : sag[i]; return `${r(p[0])} ${r(p[1])}`; }).join('L')}`;

/* ---------- the chart: bridges, arrows and stray rocks for each layout ---------- */
const chart = Object.fromEntries(layouts.map(([name, l]) => {
  const shore = coasts.map((c, i) => c.map((q) => G.onChart(l, i, q)));
  const spans: string[] = [], posts: number[][] = [], arrows: number[][] = [];
  for (let k = 0; k < 5; k++) {
    const line = sample(G.pathway(l, k), 5), wet = line.map((q) => !shore.some((c) => inPoly(q[0], q[1], c)));
    let run: Pt[] = [], best: Pt[] = [];
    line.forEach((q, i) => { if (wet[i]) { if (!run.length && i) run.push(line[i - 1]); run.push(q); } else if (run.length) { run.push(q); if (run.length > best.length) best = run; run = []; } });
    if (best.length < 2) continue;
    // Planks hang in a shallow sag between the two shores.
    const sag = best.map(([x, y], i): Pt => [x, y + Math.sin((i / (best.length - 1)) * Math.PI) * 13 * l.islands[k].s]);
    spans.push(`M${sag.map((q) => `${r(q[0])} ${r(q[1])}`).join('L')}`);
    for (const q of [sag[0], sag[sag.length - 1]]) posts.push([Math.round(q[0]), Math.round(q[1])]);
    for (const f of [0.52]) { const i = Math.round(f * (sag.length - 1)), a = sag[i - 2], b = sag[i + 2]; arrows.push([Math.round(sag[i][0]), Math.round(sag[i][1]), Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) * 57.3)]); }
    legs[name].push(joinLeg(line, best, sag));
  }
  const rocks = l.rocks.map((q) => { const c = coastOf(0, 0, 58, 40, q.seed, 0.13); return { coast: coastPath(c), rock: cliff(c, 0, 0, 74, q.seed), trees: [[-22, 4, 1], [-4, -6, 0], [18, 5, 1]] }; });
  return [name, { spans, posts, arrows, rocks, legs: legs[name] }];
}));
/** The same path written as steps from point to point, which is about a third shorter. Counted in tenths, so no rounding error builds up. */
const short = (d: string) => {
  let x = 0, y = 0, sx = 0, sy = 0, out = '', last = '';
  for (const [, c, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map((v) => Math.round(+v * 10)), up = c.toUpperCase(), size = { M: 2, L: 2, Q: 4, C: 6, H: 1, V: 1, Z: 0 }[up];
    if (size === undefined) throw new Error(`short() does not know the command ${c}`);
    if (up === 'Z') { out += 'z'; x = sx; y = sy; last = ''; continue; }
    for (let i = 0; i < n.length; i += size) {
      const step = n.slice(i, i + size).map((v, j) => (c !== up ? v : v - (up === 'V' || (up !== 'H' && j % 2) ? y : x)));
      if (up === 'H') x += step[0]; else if (up === 'V') y += step[0]; else { x += step[size - 2]; y += step[size - 1]; }
      const cmd = up === 'M' && i ? 'l' : up.toLowerCase(); if (up === 'M' && !i) { sx = x; sy = y; }
      out += (cmd === last && cmd !== 'm' ? '' : cmd) + step.map((v, j) => { const t = String(v / 10).replace(/^(-?)0\./, '$1.'); return (v < 0 || (!j && cmd !== last) ? '' : ' ') + t; }).join('');
      last = cmd;
    }
  }
  return out.replace(/^m/, 'M');
};
const out = JSON.stringify({ islands, chart }, (_, v) => (typeof v === 'string' && /^M/.test(v) ? short(v) : v));
writeFileSync(new URL('../src/map/generated/terrain.json', import.meta.url), out);
console.log(`terrain.json ${(out.length / 1024).toFixed(0)} KB · ${islands.length} islands · ${islands.reduce((n, i) => n + i.trees.length, 0)} trees · bridges ${layouts.map(([n]) => `${n} ${chart[n].spans.length}`).join(', ')}`);
