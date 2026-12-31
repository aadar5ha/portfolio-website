/* The buildings and machines on the islands. All share one scale: a storey is about 10 high, like the houses. They stand on terraces that island.ts cuts for them (FOOT),
   use the island's own colours for their walls, and keep light for what matters. Coloured in islands.css under .thing */
import { TILT, type Pt, type Thing } from '../../src/map/geography.ts';

export type Part = [name: string, d: string];
type Box = [u: number, v: number, w: number, d: number, h: number, from?: number];
const n1 = (n: number) => Math.round(n * 10) / 10;
const path = (p: readonly Pt[], end = '') => `M${p.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L')}${end}`;
const rows = (n: number) => Array.from({ length: n }, (_, i) => i);
const circle = (n: number, f: (c: number, s: number) => Pt) =>
  rows(n).map((i) => {
    const a = (i / n) * Math.PI * 2;
    return f(Math.cos(a), Math.sin(a));
  });
const chance = (a: number, b: number) => {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
/** The outline around a set of points. */
const hull = (points: Pt[]) => {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (l: Pt[]) =>
    l
      .reduce<Pt[]>((h, q) => {
        while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
        return [...h, q];
      }, [])
      .slice(0, -1);
  return [...half(p), ...half(p.reverse())];
};
/** What is left of a shape inside a convex one: rooms in a cliff are seen through their opening. */
const clip = (shape: Pt[], hole: Pt[]) => {
  const turn = Math.sign(
    hole.reduce((s, [x, y], i) => {
      const [u, v] = hole[(i + 1) % hole.length];
      return s + x * v - u * y;
    }, 0),
  );
  return hole.reduce<Pt[]>((left, a, i) => {
    const b = hole[(i + 1) % hole.length];
    const side = (p: Pt) => turn * cross(a, b, p);
    return left.flatMap((p, k) => {
      const q = left[(k + 1) % left.length];
      const s = side(p);
      const t = side(q);
      const cut: Pt[] =
        s * t < 0 ? [[p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)]] : [];
      return s >= 0 ? [p, ...cut] : cut;
    });
  }, shape);
};

/** The terrace a scene stands on: width, depth, and how far its middle lies in front of the scene's own. A hall also decides where the coast runs. */
export const FOOT: Partial<Record<Thing[0], (s: number) => [number, number, number?]>> = {
  ops: () => [100, 74, 8],
  lab: () => [128, 88, 12],
  hub: () => [104, 96],
  factory: () => [128, 100, 14],
  test: () => [70, 60, 6],
  crates: () => [52, 40],
  post: () => [100, 80, 12],
  books: (s) => [s + 26, s * 0.74 + 26],
  store: () => [92, 60],
  firewall: (s) => [s + 14, 34],
  vault: () => [120, 62, 14],
  node: () => [34, 32],
  beacon: () => [50, 46],
  notebook: () => [74, 64],
  crane: () => [36, 34],
  hall: (s) => [s * 11 + 58, 70, -35],
  archive: (s) => [s * 11 + 58, 70, -35],
};

/** Draws one scene with its middle at x, y, standing at height z, turned by `turn` degrees. */
export const scene = (
  kind: Thing[0],
  x: number,
  y: number,
  z: number,
  size: number,
  turn: number,
): Part[] | null => {
  const parts: Part[] = [];
  const c = Math.cos((turn * Math.PI) / 180);
  const s = Math.sin((turn * Math.PI) / 180);
  const way = turn < 0 ? -1 : 1;
  /** u runs along the front, v towards the viewer, h up. */
  const P = (u: number, v: number, h = 0): Pt => [x + u * c - v * s, (y + u * s + v * c) * TILT - z - h];
  const fill = (name: string, ...shapes: Pt[][]) => {
    const d = shapes
      .filter((p) => p.length > 2)
      .map((p) => path(p, 'Z'))
      .join('');
    if (d) parts.push([name, d]);
  };
  const draw = (name: string, ...lines: Pt[][]) => parts.push([name, lines.map((l) => path(l)).join('')]);
  const plan = (u: number, v: number, w: number, d: number): Pt[] => [
    [u - w / 2, v - d / 2],
    [u + w / 2, v - d / 2],
    [u + w / 2, v + d / 2],
    [u - w / 2, v + d / 2],
  ];
  /** A solid with this ground plan. `into` sees it only through an opening. */
  const solid = (name: string, plans: Pt[][], h: number, from = 0, into?: Pt[]) => {
    const tones: Record<string, Pt[][]> = { l: [], m: [], r: [], t: [] };
    const see = (p: Pt[]) => (into ? clip(p, into) : p);
    for (const ground of plans) {
      const turned = Math.sign(
        ground.reduce((sum, [u, v], i) => {
          const [a, b] = ground[(i + 1) % ground.length];
          return sum + u * b - a * v;
        }, 0),
      );
      ground.forEach((p, i) => {
        const q = ground[(i + 1) % ground.length];
        const du = q[0] - p[0];
        const dv = q[1] - p[1];
        const l = Math.hypot(du, dv) || 1;
        const nu = (turned * dv) / l;
        const nv = (turned * -du) / l;
        const nx = nu * c - nv * s;
        const ny = nu * s + nv * c;
        if (ny > 0.001)
          tones[nx < -0.12 ? 'l' : nx > 0.12 ? 'r' : 'm'].push(
            see([P(...p, from), P(...q, from), P(...q, from + h), P(...p, from + h)]),
          );
      });
      tones.t.push(see(ground.map((p) => P(...p, from + h))));
    }
    for (const t of ['l', 'm', 'r', 't']) fill(`${name} ${t}`, ...tones[t]);
  };
  const boxes = (name: string, list: Box[], into?: Pt[]) => {
    for (const b of list) solid(name, [plan(b[0], b[1], b[2], b[3])], b[4], b[5] ?? 0, into);
  };
  const drum = (name: string, r: number, h: number, from = 0, u = 0, v = 0, n = 20) =>
    solid(name, [circle(n, (a, b) => [u + a * r, v + b * r])], h, from);
  const disc = (r: number, h: number, u = 0, v = 0, n = 20) =>
    circle(n, (a, b) => P(u + a * r, v + b * r, h));
  /** The shadow falls to the lower right, longer for what is taller. */
  const shade = (ground: Pt[], h: number, from = 0) => {
    const a = ground.map((p) => P(...p, from));
    const k = Math.min(h, 60);
    return hull([...a, ...a.map(([p, q]): Pt => [p + k * 0.42, q + k * 0.2])]);
  };
  const pave = (u: number, v: number, w: number, d: number) => {
    const g = plan(u, v, w, d).map((p) => P(...p, 0.4));
    fill('pave', g);
    draw('kerb', [...g, g[0]]);
  };
  /** A picture on an upright surface: a point is [along, up], both 0 to 1. */
  type Face = (list: readonly (readonly number[])[]) => Pt[];
  const front =
    (u0: number, u1: number, v: number, h0: number, h1: number): Face =>
    (l) =>
      l.map(([a, b]) => P(u0 + (u1 - u0) * a, v, h0 + (h1 - h0) * b));
  const flank =
    (u: number, v0: number, v1: number, h0: number, h1: number): Face =>
    (l) =>
      l.map(([a, b]) => P(u, v0 + (v1 - v0) * a, h0 + (h1 - h0) * b));
  const FULL = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  const bar = (a: number, b: number, w: number, h: number) => [
    [a, b],
    [a + w, b],
    [a + w, b + h],
    [a, b + h],
  ];
  const round = (a: number, b: number, r: number, k: number, n = 14) =>
    circle(n, (p, q) => [a + p * r, b + q * r * k]);
  const near = (b: Box) => b[0] + (way * b[2]) / 2;

  /** One part of a building: walls, a roof sunk behind its parapet, light on the edges, and ribbons of glass on both sides. */
  const block = (b: Box, floors = 0, only?: 'flank') => {
    const [u, v, w, d, h, from = 0] = b;
    const top = from + h;
    const corner: Pt = [near(b), v + d / 2];
    boxes('wall', [b]);
    fill(
      'deck',
      plan(u, v, w - 5, d - 5).map((p) => P(...p, top - 1.4)),
    );
    fill('lip', [
      P(u - (w - 5) / 2, v - (d - 5) / 2, top),
      P(u + (w - 5) / 2, v - (d - 5) / 2, top),
      P(u + (w - 5) / 2, v - (d - 5) / 2, top - 1.4),
      P(u - (w - 5) / 2, v - (d - 5) / 2, top - 1.4),
    ]);
    draw(
      'crest',
      [P(u - (way * w) / 2, v + d / 2, top), P(...corner, top), P(near(b), v - d / 2, top)],
      [P(...corner, top), P(...corner, from)],
    );
    const faces: [Face, number, number][] = [
      [front(u - w / 2 + 3, u + w / 2 - 3, v + d / 2, from, top), w - 6, 1],
      [flank(near(b), v - d / 2 + 3, v + d / 2 - 3, from, top), d - 6, 2],
    ];
    const dark: Pt[][] = [];
    const lit: Pt[][] = [];
    for (const [f, long, key] of faces) {
      if (only && key === 1) continue;
      const n = Math.max(1, Math.round(long / 6.5));
      for (const r of rows(floors)) {
        const y0 = (r + 0.32) / floors - 0.03;
        const y1 = (r + 0.78) / floors - 0.03;
        dark.push(f(bar(0, y0, 1, y1 - y0)));
        for (const i of rows(n))
          if (chance(i + x, r * 3 + key + y + u) > 0.6)
            lit.push(f(bar((i + 0.09) / n, y0, 0.82 / n, y1 - y0)));
      }
    }
    if (dark.length) fill('glass', ...dark);
    if (lit.length) fill('lit', ...lit);
  };
  /** What stands on a flat roof: air conditioning, skylights, panels. */
  const plant = (h: number, list: [number, number][]) => {
    for (const [u, v] of list) {
      boxes('steelwork', [[u, v, 8, 6, 4, h - 1.4]]);
      fill('void r', disc(1.9, h + 2.6, u, v, 10));
    }
  };
  const panels = (h: number, u: number, v: number, n: number, m: number) => {
    for (const j of rows(m)) {
      const q = [
        P(u, v + j * 7, h),
        P(u + n * 6, v + j * 7, h),
        P(u + n * 6, v + j * 7 - 4, h + 3),
        P(u, v + j * 7 - 4, h + 3),
      ];
      fill('panel', q);
      draw(
        'cells',
        ...rows(n - 1).map((i) => [
          P(u + (i + 1) * 6, v + j * 7, h),
          P(u + (i + 1) * 6, v + j * 7 - 4, h + 3),
        ]),
      );
    }
  };
  const door = (u: number, v: number, h = 6.5, w = 5) => {
    const f = front(u - w / 2, u + w / 2, v + 0.1, 0, h);
    fill('void r', f(FULL));
    draw(
      'fine',
      f([
        [0, 0],
        [0, 1],
        [1, 1],
        [1, 0],
      ]),
    );
  };
  const ground = (...list: Box[]) =>
    fill('dim', ...list.map((b) => shade(plan(b[0], b[1], b[2], b[3]), b[4] + (b[5] ?? 0))));
  const cube = (u: number, v: number, h: number, k: number) => {
    solid('lume', [plan(u, v, k, k)], k, h);
    const n = P(u + (way * k) / 2, v + k / 2, h + k);
    draw(
      'edge',
      [n, P(u + (way * k) / 2, v + k / 2, h)],
      [n, P(u - (way * k) / 2, v + k / 2, h + k)],
      [n, P(u + (way * k) / 2, v - k / 2, h + k)],
    );
  };
  /** A robot arm: base, limbs and a gripper, bent through these points. */
  const arm = (u: number, v: number, from: number, k: number, points: [number, number][], side = way) => {
    fill('dim', disc(15 * k, from, u + 3 * k, v + 2 * k));
    drum('steelwork', 13 * k, 8 * k, from, u, v, 14);
    const o = P(u, v, from + 8 * k);
    const p = points.map(([a, b]): Pt => [o[0] + a * k * side, o[1] - b * k]);
    const limb = (a: Pt, b: Pt, wa: number, wb: number) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let nx = -(b[1] - a[1]) / l;
      let ny = (b[0] - a[0]) / l;
      if (nx < 0) {
        nx = -nx;
        ny = -ny;
      }
      const e = (q: Pt, w: number): Pt => [q[0] + nx * w * k, q[1] + ny * w * k];
      fill('amber l', [e(a, -wa), e(b, -wb), e(b, wb), e(a, wa)]);
      fill('amber r', [e(a, wa * 0.2), e(b, wb * 0.2), e(b, wb), e(a, wa)]);
    };
    p.slice(1, -1).forEach((q, i) => limb(p[i], q, 7 - i * 1.6, 6 - i * 1.8));
    const joint = (q: Pt, r: number) => circle(12, (a, b): Pt => [q[0] + a * r * k, q[1] + b * r * k]);
    fill('amber t', ...p.slice(0, -1).map((q, i) => joint(q, 8 - i * 1.5)));
    fill('steelwork r', ...p.slice(0, -1).map((q, i) => joint(q, 3.6 - i * 0.6)));
    const [w, tip] = [p[p.length - 2], p[p.length - 1]];
    draw(
      'steel',
      [w, [w[0], tip[1]]],
      [
        [w[0] - 5 * k, tip[1] + 4 * k],
        [w[0] - 5 * k, tip[1]],
        [w[0] + 5 * k, tip[1]],
        [w[0] + 5 * k, tip[1] + 4 * k],
      ],
    );
    return tip;
  };

  const cliffHall = () => {
    // a server hall in the cliff itself: the opening has a frame, a floor that comes forward, and light from its ceiling
    const w = size * 11 + 12;
    const D = 26;
    const floor = -33;
    const top = -8;
    const frame = front(-w / 2 - 4, w / 2 + 4, 0, floor - 3, top + 4);
    const hole = front(-w / 2, w / 2, 0, floor, top)(FULL);
    const see = (...p: Pt[]) => clip(p, hole);
    const far = (-way * w) / 2;
    fill('wall m', frame(FULL));
    const e = frame(FULL);
    draw('crest', [e[3], e[2]]);
    fill('void r', hole);
    fill('void l', see(P(-w / 2, -D, floor), P(w / 2, -D, floor), P(w / 2, -D, top), P(-w / 2, -D, top)));
    fill('void m', see(P(far, 0, floor), P(far, -D, floor), P(far, -D, top), P(far, 0, top)));
    fill('void t', see(P(-w / 2, 0, floor), P(w / 2, 0, floor), P(w / 2, -D, floor), P(-w / 2, -D, floor)));
    const list = rows(size);
    const at = (i: number) => (i - (size - 1) / 2) * 11;
    const face = (i: number) => front(at(i) - 4.4, at(i) + 4.4, -7.9, floor, floor + 17);
    solid(
      'steelwork',
      list.map((i) => plan(at(i), -12, 8.8, 8)),
      17,
      floor,
      hole,
    );
    if (kind === 'hall')
      fill(
        'px',
        ...list.flatMap((i) =>
          rows(6).flatMap((r) =>
            [0, 1].map((k) =>
              face(i)(bar(0.18 + k * 0.36, 0.14 + r * 0.13, (i * 5 + r * 3 + k) % 4 ? 0.28 : 0.12, 0.055)),
            ),
          ),
        ),
      );
    else {
      fill('wall t', ...list.flatMap((i) => [0.72, 0.3].map((b) => face(i)(round(0.5, b, 0.36, 0.52)))));
      fill('void r', ...list.flatMap((i) => [0.72, 0.3].map((b) => face(i)(round(0.5, b, 0.12, 0.52, 8)))));
    }
    draw(
      'lamp',
      ...rows(3).map((i) => {
        const u = (i - 1) * w * 0.31;
        const h = top - D * TILT + 2.5;
        return [P(u - 9, -D, h), P(u + 9, -D, h)];
      }),
    );
    boxes('wall', [[0, 4, w + 8, 8, 2.6, floor - 2.6]]);
    draw(
      'railing',
      [P(-w / 2 - 3, 7.6, floor + 4), P(w / 2 + 3, 7.6, floor + 4)],
      ...rows(size + 2).map((i) => {
        const u = -w / 2 - 3 + (i * (w + 6)) / (size + 1);
        return [P(u, 7.6, floor), P(u, 7.6, floor + 4)];
      }),
    );
    draw('ray', [P(-w / 2 - 3, 8.1, floor - 1.3), P(w / 2 + 3, 8.1, floor - 1.3)]);
  };

  const scenes: Partial<Record<Thing[0], () => void>> = {
    ops: () => {
      // control centre: a glazed hall with the world on its video wall
      pave(0, 9, 92, 62);
      ground([0, -4, 76, 36, 27], [0, 27, 40, 4, 2]);
      block([0, -4, 76, 36, 11], 1);
      block([-3, -5, 70, 32, 17, 11]);
      const f = front(-33, 27, 11.1, 13, 26);
      fill('screen', f(FULL));
      fill(
        'px',
        ...[
          [
            [0.35, 0.78],
            [0.42, 0.88],
            [0.47, 0.72],
            [0.42, 0.56],
            [0.39, 0.62],
          ],
          [
            [0.43, 0.5],
            [0.47, 0.42],
            [0.45, 0.14],
            [0.42, 0.3],
          ],
          [
            [0.51, 0.8],
            [0.57, 0.88],
            [0.7, 0.84],
            [0.72, 0.66],
            [0.65, 0.5],
            [0.6, 0.6],
            [0.55, 0.62],
          ],
          [
            [0.52, 0.54],
            [0.58, 0.52],
            [0.57, 0.24],
            [0.54, 0.2],
          ],
          [
            [0.66, 0.34],
            [0.71, 0.34],
            [0.7, 0.2],
            [0.665, 0.22],
          ],
        ].map(f),
        ...rows(5).map((i) => f(bar(0.79 + i * 0.038, 0.16, 0.022, [0.18, 0.34, 0.26, 0.5, 0.62][i]))),
      );
      draw(
        'fine',
        ...rows(5).map((i) =>
          f([
            [0.04, 0.8 - i * 0.14],
            [[0.24, 0.18, 0.27, 0.14, 0.22][i], 0.8 - i * 0.14],
          ]),
        ),
      );
      draw(
        'mullion',
        ...[0.31, 0.75].map((a) =>
          f([
            [a, 0],
            [a, 1],
          ]),
        ),
      );
      const g = flank(way * 35 - 3 + 0.1 * way, -18, 8, 13, 26);
      fill('glass', g(FULL));
      draw(
        'mullion',
        ...[0.25, 0.5, 0.75].map((a) =>
          g([
            [a, 0],
            [a, 1],
          ]),
        ),
      );
      plant(28, [
        [-24, -11],
        [-12, -11],
      ]);
      panels(27, 6, -4, 3, 2);
      door(20, 14);
      draw(
        'steel',
        [P(-28, 4, 27), P(-28, 4, 45)],
        [P(-31, 4, 38), P(-25, 4, 38)],
        [P(-30, 4, 42), P(-26, 4, 42)],
      );
      parts.push(['pad', path([P(-28, 4, 46)]) + 'h.1']);
      draw('ray', [P(-40, 32, 0.6), P(40, 32, 0.6)]);
    },
    hall: () => cliffHall(),
    archive: () => cliffHall(),
    lab: () => {
      // the Linux lab: its street front is a terminal, and a wing full of servers cools itself through the roof
      pave(2, 12, 120, 76);
      const wing: Box = [38, -4, 38, 40, 19];
      const main: Box = [-16, -6, 64, 38, 34];
      ground(wing, main);
      const order = way > 0 ? [main, wing] : [wing, main];
      for (const b of order)
        if (b === main) {
          block(main, 3, 'flank');
          const f = front(-45, 13, 13.1, 10, 31);
          fill('screen', f(FULL));
          draw(
            'tick',
            f([
              [0.07, 0.84],
              [0.13, 0.7],
              [0.07, 0.56],
            ]),
            f([
              [0.17, 0.56],
              [0.26, 0.56],
            ]),
          );
          draw(
            'fine',
            ...rows(4).map((i) =>
              f([
                [0.07, 0.42 - i * 0.1],
                [[0.52, 0.36, 0.6, 0.28][i], 0.42 - i * 0.1],
              ]),
            ),
            ...rows(6).map((i) =>
              f([
                [0.68, 0.84 - i * 0.13],
                [[0.92, 0.84, 0.9, 0.78, 0.94, 0.82][i], 0.84 - i * 0.13],
              ]),
            ),
          );
          const g = front(-45, 13, 13.1, 1.5, 7.5);
          fill('glass', g(FULL));
          fill('lit', ...[1, 2, 5, 7].map((i) => g(bar(i / 9 + 0.01, 0, 0.092, 1))));
          draw(
            'mullion',
            ...rows(8).map((i) =>
              g([
                [(i + 1) / 9, 0],
                [(i + 1) / 9, 1],
              ]),
            ),
          );
          plant(34, [
            [-38, -16],
            [-27, -16],
          ]);
          panels(33, -16, -8, 4, 2);
        } else {
          block(wing);
          const f = front(23, 53, 16.1, 3, 15);
          fill('void r', ...rows(5).map((i) => f(bar(i * 0.205, 0, 0.17, 1))));
          fill(
            'px',
            ...rows(5).flatMap((i) =>
              rows(3).map((r) =>
                f(bar(i * 0.205 + 0.03, 0.18 + r * 0.26, chance(i, r) > 0.4 ? 0.11 : 0.05, 0.08)),
              ),
            ),
          );
          const k = flank(near(wing) + way * 0.1, -20, 12, 4, 14);
          fill('void r', ...rows(5).map((i) => k(bar(0, i * 0.2, 1, 0.1))));
          for (const [u, v] of [
            [29, -12],
            [47, -12],
            [29, 5],
            [47, 5],
          ]) {
            fill('steelwork l', disc(7, 19.6, u, v));
            fill('void r', disc(5.6, 19.8, u, v));
            draw(
              'blade',
              ...rows(3).map((i) => {
                const a = (i / 3) * Math.PI + 0.3;
                return [
                  P(u - Math.cos(a) * 5, v - Math.sin(a) * 5, 20),
                  P(u + Math.cos(a) * 5, v + Math.sin(a) * 5, 20),
                ];
              }),
            );
          }
        }
      draw(
        'ray',
        [P(-48, 28, 0.6), P(-20, 28, 0.6), P(-12, 36, 0.6), P(54, 36, 0.6)],
        [P(-48, 34, 0.6), P(-24, 34, 0.6), P(-16, 42, 0.6), P(54, 42, 0.6)],
      );
      boxes('pave', [
        [-34, 44, 16, 4, 2],
        [30, 26, 16, 4, 2],
      ]);
    },
    hub: () => {
      // a small network, built: a hub in the middle and five cabinets, each on its own line
      const spots = rows(5).map((i): Pt => {
        const a = (i / 5) * Math.PI * 2 + 0.5;
        return [Math.cos(a) * 36, Math.sin(a) * 33];
      });
      const g = disc(47, 0.4, 0, 0, 36);
      fill('pave', g);
      draw('kerb', [...g, g[0]]);
      const r2 = disc(36, 0.5, 0, 0, 30);
      draw('fine', [...r2, r2[0]]);
      draw('halo', ...spots.map((p): Pt[] => [P(0, 0, 0.6), P(...p, 0.6)]));
      draw('ray', ...spots.map((p): Pt[] => [P(0, 0, 0.6), P(...p, 0.6)]));
      const cabinet = ([u, v]: Pt) => {
        ground([u, v, 9, 8, 13]);
        boxes('wall', [[u, v, 9, 8, 13]]);
        const f = front(u - 3.2, u + 3.2, v + 4.1, 2, 11);
        fill('screen', f(FULL));
        fill('px', ...rows(3).map((i) => f(bar(0.16, 0.16 + i * 0.27, 0.66, 0.12))));
      };
      const back = (p: Pt) => p[0] * s + p[1] * c < 0;
      spots
        .filter(back)
        .sort((a, b) => a[1] - b[1])
        .forEach(cabinet);
      fill(
        'dim',
        shade(
          circle(12, (a, b) => [a * 14, b * 14]),
          20,
        ),
      );
      drum('wall', 14, 5, 0, 0, 0, 12);
      drum('clear-glass', 12.5, 6, 5, 0, 0, 12);
      drum('wall', 15, 3, 11, 0, 0, 12);
      fill('deck', disc(12.5, 14, 0, 0, 12));
      cube(0, 0, 17, 9);
      spots
        .filter((p) => !back(p))
        .sort((a, b) => a[1] - b[1])
        .forEach(cabinet);
    },
    factory: () => {
      // the build lab: a low workshop with a saw-tooth roof; in the yard a robot puts the last chip on a board
      pave(0, 16, 120, 90);
      const b: Box = [-2, -14, 100, 44, 21];
      const [u, v, w, d, h] = b;
      const yb = v + d / 2;
      ground([b[0], b[1], b[2], b[3], 28]);
      boxes('wall', [b]);
      draw('crest', [P(near(b), yb, 0), P(near(b), yb, h)]);
      const n = 5;
      const step = w / n;
      const teeth = rows(n).map((i) => u - w / 2 + i * step);
      if (way < 0) teeth.reverse();
      for (const a of teeth) {
        const [lo, hi] = way > 0 ? [a, a + step] : [a + step, a];
        fill('wall t', [P(lo, v - d / 2, h), P(hi, v - d / 2, h + 9), P(hi, yb, h + 9), P(lo, yb, h)]);
        draw(
          'cladding',
          ...[0.33, 0.66].map((t) => [
            P(lo + (hi - lo) * t, v - d / 2, h + 9 * t),
            P(lo + (hi - lo) * t, yb, h + 9 * t),
          ]),
        );
        fill(way > 0 ? 'wall l' : 'wall r', [P(lo, yb, h), P(hi, yb, h), P(hi, yb, h + 9)]);
        fill('glass', [
          P(hi, v - d / 2 + 2, h + 1),
          P(hi, yb - 2, h + 1),
          P(hi, yb - 2, h + 8),
          P(hi, v - d / 2 + 2, h + 8),
        ]);
        fill('lit', [
          P(hi, v - d / 2 + 10, h + 1.6),
          P(hi, yb - 14, h + 1.6),
          P(hi, yb - 14, h + 7.4),
          P(hi, v - d / 2 + 10, h + 7.4),
        ]);
        draw('crest', [P(lo, yb, h), P(hi, yb, h + 9), P(hi, v - d / 2, h + 9)]);
      }
      for (const [k, a] of [-44, -20, 4].entries()) {
        const f = front(a, a + 19, yb + 0.1, 0, 16);
        fill('void r', f(FULL));
        fill(
          'void l',
          f([
            [0.12, 0.2],
            [0.88, 0.2],
            [0.88, 1],
            [0.12, 1],
          ]),
        );
        draw(
          'lamp',
          f([
            [0.25, 0.82],
            [0.75, 0.82],
          ]),
        );
        if (k === 1) {
          fill('px', f(bar(0.24, 0.34, 0.2, 0.26)));
          fill('steelwork l', f(bar(0.54, 0.2, 0.26, 0.4)));
        } else {
          fill('steelwork l', f(bar(0.2, 0.2, 0.24, 0.34)), f(bar(0.52, 0.2, 0.3, 0.22)));
          fill('amber l', f(bar(0.24, 0.54, 0.14, 0.12)));
        }
      }
      const r = front(29, 45, yb + 0.1, 3, 16);
      fill('glass', r(FULL));
      fill('lit', r(bar(0.34, 0, 0.3, 1)));
      draw(
        'mullion',
        r([
          [0.33, 0],
          [0.33, 1],
        ]),
        r([
          [0.66, 0],
          [0.66, 1],
        ]),
      );
      const B = (a: number, q: number): Pt => P(-22 + a * 46, 38 + q * 26, 3);
      boxes('board', [[-22, 38, 46, 26, 3]]);
      draw(
        'trace',
        ...[-0.36, -0.2, 0.2, 0.36].flatMap((q) =>
          [-1, 1].map((k) => [B(k * 0.44, q), B(k * 0.3, q), B(k * 0.2, q * 0.45)]),
        ),
      );
      boxes('steelwork', [
        [-38, 44, 5, 5, 2.4, 3],
        [-6, 33, 5, 6, 2.4, 3],
      ]);
      fill('void r', [B(-0.16, -0.24), B(0.16, -0.24), B(0.16, 0.24), B(-0.16, 0.24)]);
      const [tx, ty] = arm(
        26,
        38,
        0,
        0.5,
        [
          [0, 4],
          [-10, 46],
          [38, 84],
          [86, 70],
          [86, 42],
        ],
        -1,
      );
      const q = (a: number, e: number, l = 0): Pt => [
        tx + a * c - e * s,
        ty + 6 + (a * s + e * c) * TILT - l,
      ];
      fill('void m', [q(-6, 5), q(6, 5), q(6, 5, 3), q(-6, 5, 3)]);
      fill(
        'void r',
        way > 0
          ? [q(6, 5), q(6, -5), q(6, -5, 3), q(6, 5, 3)]
          : [q(-6, -5), q(-6, 5), q(-6, 5, 3), q(-6, -5, 3)],
      );
      fill('steelwork t', [q(-6, -5, 3), q(6, -5, 3), q(6, 5, 3), q(-6, 5, 3)]);
      draw('mark-floor', [P(-56, 57, 0.6), P(56, 57, 0.6)]);
    },
    test: () => {
      pave(0, 8, 64, 52);
      const b: Box = [0, -6, 48, 28, 24];
      ground(b);
      block(b, 2, 'flank');
      const f = front(-20, 8, 8.1, 9, 21);
      fill('screen', f(FULL));
      draw(
        'halo',
        f([
          [0.32, 0.5],
          [0.45, 0.24],
          [0.7, 0.78],
        ]),
      );
      draw(
        'tick',
        f([
          [0.32, 0.5],
          [0.45, 0.24],
          [0.7, 0.78],
        ]),
      );
      const g = front(11, 21, 8.1, 9, 21);
      fill('glass', g(FULL));
      draw(
        'mullion',
        g([
          [0.5, 0],
          [0.5, 1],
        ]),
      );
      const l = front(-20, 21, 8.1, 1, 6.5);
      fill('glass', l(FULL));
      fill('lit', l(bar(0.2, 0, 0.18, 1)), l(bar(0.62, 0, 0.2, 1)));
      plant(24, [
        [-13, -11],
        [-3, -11],
      ]);
      draw('steel', [P(15, -10, 24), P(15, -10, 38)]);
      parts.push(['pad', path([P(15, -10, 39)]) + 'h.1']);
    },
    crates: () => {
      const list: [string, Box][] = [
        ['crate', [-10, -8, 20, 9, 9]],
        ['crate', [12, -8, 20, 9, 9]],
        ['crate', [-6, -8, 20, 9, 9, 9]],
        ['tile', [-8, 7, 20, 9, 9]],
        ['crate', [14, 7, 20, 9, 9]],
      ];
      ground(...list.map(([, b]) => b));
      for (const [name, b] of list) {
        boxes(name, [b]);
        const [u, v, w, d, h, from = 0] = b;
        const f = front(u - w / 2, u + w / 2, v + d / 2, from, from + h);
        draw(
          'cladding',
          ...rows(6).map((k) =>
            f([
              [0.14 + k * 0.144, 0.1],
              [0.14 + k * 0.144, 0.9],
            ]),
          ),
        );
        draw('crest', [
          P(u - (way * w) / 2, v + d / 2, from + h),
          P(near(b), v + d / 2, from + h),
          P(near(b), v - d / 2, from + h),
        ]);
      }
    },
    post: () => {
      // the mail room: letters come in through the docks and leave as light
      pave(0, 14, 92, 72);
      const b: Box = [0, -8, 76, 36, 23];
      ground(b);
      block(b, 2, 'flank');
      const f = front(-34, 34, 10.1, 13, 20);
      fill('glass', f(bar(0, 0, 0.6, 1)));
      fill('lit', ...[0, 2, 3, 6].map((i) => f(bar(0.004 + i * 0.075, 0, 0.067, 1))));
      draw(
        'mullion',
        ...rows(7).map((i) =>
          f([
            [0.075 * (i + 1), 0],
            [0.075 * (i + 1), 1],
          ]),
        ),
      );
      const docks = [-26, -8, 10].map((a) => front(a - 6, a + 6, 10.1, 0, 9.5));
      fill('void r', ...docks.map((k) => k(FULL)));
      fill('steelwork l', ...docks.map((k) => k(bar(0, 0.62, 1, 0.38))));
      draw(
        'ray',
        ...docks.map((k) =>
          k([
            [0, 0.62],
            [1, 0.62],
          ]),
        ),
      );
      door(28, 10.1);
      for (const u of [-26, 10]) {
        const van: Box = [u, 24, 8, 16, 8];
        ground(van);
        boxes('wall', [van]);
        fill('glass', flank(u + way * 4.1, 25, 31, 3.6, 6.6)(FULL));
        fill('px', front(u - 3, u - 1.4, 32.1, 1, 2.4)(FULL), front(u + 1.4, u + 3, 32.1, 1, 2.4)(FULL));
      }
      // its sign on the roof: an envelope
      draw('steel', [P(-10, -2, 22), P(-10, -2, 28)], [P(14, -2, 22), P(14, -2, 28)]);
      const e = front(-14, 18, -2, 27, 46);
      draw('halo', [...e(FULL), e(FULL)[0]]);
      fill('screen', e(FULL));
      fill(
        'lume l',
        e([
          [0, 1],
          [0.5, 0.44],
          [1, 1],
        ]),
      );
      draw(
        'ray',
        [...e(FULL), e(FULL)[0]],
        e([
          [0, 1],
          [0.5, 0.44],
          [1, 1],
        ]),
        e([
          [0, 0],
          [0.36, 0.6],
        ]),
        e([
          [1, 0],
          [0.64, 0.6],
        ]),
      );
      plant(23, [
        [-28, -14],
        [28, -14],
      ]);
    },
    books: () => {
      // the library: storeys like a pile of books, with reading rooms between the covers
      const n = size > 70 ? 4 : 3;
      ground([0, 0, size, size * 0.74, n * 11 + 3]);
      boxes('wall', [[0, 0, size * 0.94, size * 0.7, 3]]);
      for (const i of rows(n)) {
        const u = [0, 4, -3, 2][i];
        const v = [0, -2, 2, -1][i];
        const w = size - [0, 9, 3, 14][i];
        const d = w * 0.74;
        const from = 3 + i * 11;
        const b: Box = [u, v, w - 9, d - 9, 6.5, from];
        boxes('void', [b]);
        const f = front(u - w / 2 + 6, u + w / 2 - 6, v + d / 2 - 4.4, from, from + 6.5);
        const g = flank(near(b) + way * 0.1, v - d / 2 + 6, v + d / 2 - 6, from, from + 6.5);
        const m = Math.round(w / 5);
        fill('glass', f(FULL), g(FULL));
        fill(
          'lit',
          ...rows(m)
            .filter((k) => chance(k, i + x) > 0.42)
            .map((k) => f(bar((k + 0.12) / m, 0.12, 0.76 / m, 0.76))),
          ...rows(m)
            .filter((k) => chance(k + 9, i + y) > 0.62)
            .map((k) => g(bar((k + 0.12) / m, 0.12, 0.76 / m, 0.76))),
        );
        boxes('wall', [[u, v, w, d, 4.5, from + 6.5]]);
        const top = from + 11;
        draw('crest', [
          P(u - (way * w) / 2, v + d / 2, top),
          P(u + (way * w) / 2, v + d / 2, top),
          P(u + (way * w) / 2, v - d / 2, top),
        ]);
        if (i === n - 1) {
          fill(
            'deck',
            plan(u, v, w - 7, d - 7).map((p) => P(...p, top)),
          );
          if (n > 3) {
            plant(top + 1, [[u - 18, v - 14]]);
            panels(top, u - 4, v, 4, 2);
          }
        }
      }
      door(0, size * 0.35 + 0.2, 8, 7);
    },
    notebook: () => {
      // an open book in stone, on the square in front of the library
      const g = plan(0, 0, 66, 54).map((p) => P(...p, 0.4));
      fill('pave', g);
      draw('kerb', [...g, g[0]]);
      ground([0, 0, 50, 34, 6]);
      boxes('wall', [[0, 0, 52, 36, 3.5]]);
      const T = [0, 0.15, 0.3, 0.5, 0.75, 1];
      const leaf =
        (k: number) =>
        (a: number, b: number): Pt =>
          P(k * a * 23, -15 + b * 30, 5 + Math.sin(Math.min(1, a * 1.2) * Math.PI) * 4 + a);
      for (const k of [-1, 1]) {
        const l = leaf(k);
        fill('leaf', [...T.map((a) => l(a, 0)), ...[...T].reverse().map((a) => l(a, 1))]);
        fill('wall r', [...T.map((a) => l(a, 1)), P(k * 23, 15, 3.5), P(0, 15, 3.5)]);
        draw(
          'ink',
          ...rows(k < 0 ? 6 : 3).map((i) =>
            T.slice(1, i % 3 === 2 ? 4 : 6).map((a) => l(a * 0.9, 0.14 + i * 0.13)),
          ),
        );
      }
      const l = leaf(1);
      const pic = [l(0.16, 0.56), l(0.88, 0.56), l(0.88, 0.9), l(0.16, 0.9)];
      fill('screen', pic);
      draw('ray', [l(0.24, 0.64), l(0.34, 0.72), l(0.24, 0.8)], [l(0.42, 0.8), l(0.58, 0.8)]);
    },
    store: () => {
      // databases: three silos, each in three rings with light between them
      pave(0, 0, 86, 52);
      for (const [u, v, r, n] of [
        [-24, -6, 13, 3],
        [6, -10, 13, 4],
        [28, 10, 10, 2],
      ]) {
        fill(
          'dim',
          shade(
            circle(14, (a, b) => [u + a * r, v + b * r]),
            n * 9,
          ),
        );
        for (const i of rows(n)) {
          drum('wall', r, 7.4, i * 9, u, v, 18);
          if (i < n - 1) drum('lume', r - 1.5, 1.6, 7.4 + i * 9, u, v, 18);
        }
        const h = n * 9 - 1.6;
        fill('deck', disc(r - 2.4, h, u, v));
        fill('px', ...rows(n).map((i) => front(u - 2.4, u + 2.4, v + r, i * 9 + 3, i * 9 + 4.6)(FULL)));
      }
      draw('ray', [P(-24, 9, 0.6), P(-24, 18, 0.6), P(20, 18, 0.6)], [P(6, 5, 0.6), P(6, 18, 0.6)]);
    },
    firewall: () => {
      // a wall along the edge of the square. The gate lets through only what passes the check
      const L = size / 2;
      const gap = 13;
      const wall = (u0: number, u1: number) => {
        const b: Box = [(u0 + u1) / 2, 0, Math.abs(u1 - u0), 8, 13];
        ground(b);
        boxes('wall', [b]);
        const f = front(u0, u1, 4.1, 0, 13);
        draw(
          'cladding',
          ...[0.33, 0.66].map((k) =>
            f([
              [0, k],
              [1, k],
            ]),
          ),
          ...rows(3).flatMap((r) =>
            rows(6).map((i) => {
              const a = (i + (r % 2 ? 0.5 : 1)) / 6.5;
              return f([
                [a, r / 3],
                [a, (r + 1) / 3],
              ]);
            }),
          ),
        );
        draw(
          'ray',
          f([
            [0.03, 0.92],
            [0.97, 0.92],
          ]),
        );
        draw('crest', [P(u0, 4, 13), P(u1, 4, 13)]);
      };
      const tower = (u: number) => {
        const b: Box = [u, 0, 15, 15, 26];
        ground(b);
        block(b);
        fill('px', front(u - 1.2, u + 1.2, 7.6, 9, 20)(FULL));
      };
      const sides: [number, number][] = [
        [-L, -gap - 7],
        [gap + 7, L],
      ];
      const posts = [-gap - 2, gap + 2];
      if (way < 0) {
        sides.reverse();
        posts.reverse();
      }
      wall(...sides[0]);
      tower(posts[0]);
      const f = front(-gap + 5, gap - 5, 2, 0, 17);
      fill('lume l', f(FULL));
      draw(
        'ray',
        ...rows(5).map((i) =>
          f([
            [0, 0.12 + i * 0.19],
            [1, 0.12 + i * 0.19],
          ]),
        ),
      );
      boxes('wall', [[0, 0, gap * 2 - 10, 9, 5, 17]]);
      tower(posts[1]);
      wall(...sides[1]);
      const e = [
        [0, 19],
        [8, 16],
        [8, 8],
        [5, 3],
        [0, 0],
        [-5, 3],
        [-8, 8],
        [-8, 16],
      ].map(([a, q]): Pt => P(a, 4, 24 + q));
      draw('halo', [...e, e[0]]);
      fill('screen', e);
      fill('lume l', e);
      draw('ray', [...e, e[0]], [P(-3.6, 4, 34), P(-0.8, 4, 31), P(4, 4, 37)]);
    },
    vault: () => {
      // the key vault: a portal in the foot of the mountain. Its wings hold back the rock, its round door stands a little open
      const g = plan(0, 24, 104, 36).map((p) => P(...p, 0.4));
      fill('pave', g);
      draw('kerb', [...g, g[0]]);
      ground([0, 0, 64, 12, 34]);
      const step = (k: number) => {
        for (const [a, h] of way * k > 0
          ? [
              [52, 12],
              [41, 20],
            ]
          : [
              [52, 12],
              [41, 20],
            ]) {
          boxes('wall', [[k * a, -2, 11, 10, h]]);
          draw('crest', [P(k * a - 5.5, 3, h), P(k * a + 5.5, 3, h)]);
        }
      };
      step(-way);
      boxes('wall', [[0, 0, 72, 14, 36]]);
      step(way);
      draw('crest', [P(-36, 7, 36), P(36, 7, 36)], [P(way * 36, 7, 36), P(way * 36, 7, 0)]);
      const f = (r: number, u = 0): Pt[] => circle(26, (a, b) => P(u + a * r, 7.1, 16.5 + b * r));
      fill('void l', front(-31, 31, 7.05, 0, 33)(FULL));
      boxes('wall', [
        [-27, 7, 6, 4, 33],
        [27, 7, 6, 4, 33],
      ]);
      fill('wall m', f(15.4));
      fill('void r', f(13.4));
      draw('halo', [...f(13), f(13)[0]]);
      fill('px', f(12.4));
      fill('void r', f(11.6, 1.4));
      fill('steelwork l', f(11.4, -4));
      draw(
        'beam',
        [...f(11.4, -4), f(11.4, -4)[0]],
        [...f(7, -4), f(7, -4)[0]],
        ...rows(3).map((i) => {
          const a = (i * Math.PI) / 3 + 0.3;
          return [
            P(-4 - Math.cos(a) * 7, 7.1, 16.5 - Math.sin(a) * 7),
            P(-4 + Math.cos(a) * 7, 7.1, 16.5 + Math.sin(a) * 7),
          ];
        }),
      );
      fill('beam-fill', f(2.4, -4));
      draw('ray', [P(-23, 7.2, 30), P(23, 7.2, 30)]);
      boxes('pave', [[0, 13, 34, 9, 2]]);
      for (const u of [-44, 44]) {
        ground([u, 34, 5, 5, 15]);
        boxes('wall', [[u, 34, 5, 5, 13]]);
        boxes('lume', [[u, 34, 4, 4, 3, 13]]);
      }
      draw('ray', [P(-9, 18, 0.6), P(-9, 42, 0.6)], [P(9, 18, 0.6), P(9, 42, 0.6)]);
    },
    node: () => {
      // one link of the chain: a certificate, held as light above its stone
      const g = disc(15, 0.4, 0, 0, 24);
      fill('pave', g);
      draw('kerb', [...g, g[0]]);
      ground([0, 0, 14, 14, 8]);
      boxes('wall', [
        [0, 0, 16, 16, 3],
        [0, 0, 11, 11, 6, 3],
      ]);
      draw('crest', [P(-way * 5.5, 5.5, 9), P(way * 5.5, 5.5, 9), P(way * 5.5, -5.5, 9)]);
      draw(
        'ray',
        front(
          -3.4,
          3.4,
          5.6,
          5,
          7,
        )([
          [0, 0],
          [1, 0],
        ]),
      );
      cube(0, 0, 12, size);
    },
    beacon: () => {
      // a harbour light on the shore
      const g = disc(20, 0.4, 0, 0, 28);
      fill('pave', g);
      draw('kerb', [...g, g[0]]);
      const ring = (r: number) => circle(14, (a, b): Pt => [a * r, b * r]);
      const h = 46;
      fill('dim', shade(ring(9), h));
      boxes('wall', [[13, 2, 13, 11, 9]]);
      drum('wall', 11, 4, 0, 0, 0, 14);
      const low = ring(8.5);
      const high = ring(5.4);
      low.forEach((p, i) => {
        const j = (i + 1) % 14;
        const q = low[j];
        const nx = (p[0] + q[0]) * c - (p[1] + q[1]) * s;
        const ny = (p[0] + q[0]) * s + (p[1] + q[1]) * c;
        if (ny > 0)
          fill(`wall ${nx < -4 ? 'l' : nx > 4 ? 'r' : 'm'}`, [
            P(...p, 4),
            P(...q, 4),
            P(...high[j], h),
            P(...high[i], h),
          ]);
      });
      drum('wall', 8, 2, h, 0, 0, 14);
      fill(
        'halo-fill',
        circle(16, (a, b): Pt => [P(0, 0)[0] + a * 15, P(0, 0, h + 6)[1] + b * 15]),
      );
      drum('lume', 4.6, 8, h + 2, 0, 0, 10);
      drum('steelwork', 6, 2.4, h + 10, 0, 0, 14);
      draw('railing', disc(8, h + 5, 0, 0, 16));
      fill('px', front(-1, 1, 7.6, 16, 20)(FULL), front(-1, 1, 7, 28, 32)(FULL));
    },
    crane: () => {
      drum('wall', 13, 3);
      const [a, b] = arm(0, 0, 3, size / 100, [
        [0, 4],
        [-12, 48],
        [42, 82],
        [96, 60],
        [96, -6],
      ]);
      const k = 5.4;
      const at = ([u, v]: number[]): Pt => [a + u, b + v + 5];
      fill(
        'lume t',
        [
          [0, -k],
          [k, -k / 2],
          [0, 0],
          [-k, -k / 2],
        ].map(at),
      );
      fill(
        'lume l',
        [
          [-k, -k / 2],
          [0, 0],
          [0, k],
          [-k, k / 2],
        ].map(at),
      );
      fill(
        'lume r',
        [
          [k, -k / 2],
          [0, 0],
          [0, k],
          [k, k / 2],
        ].map(at),
      );
      draw('edge', [at([-k, -k / 2]), at([0, 0]), at([k, -k / 2])], [at([0, 0]), at([0, k])]);
    },
    cubes: () => {
      for (const [u, v, k] of [
        [-10, -10, 9],
        [6, -9, 12],
        [-20, 3, 8],
        [18, 1, 8],
        [-3, 6, 11],
        [11, 11, 7],
      ]) {
        fill('dim', shade(plan(u, v, k, k), k));
        cube(u, v, 0, k);
      }
    },
    bridge: () => {
      // a truss bridge with the fibre on its deck
      const L = size / 2;
      const n = 10;
      const wide = 8;
      const deck = (v: number, h = 0) =>
        rows(n + 1).map((i) => P(-L + (i / n) * size, v, 1 + 3 * Math.sin((i / n) * Math.PI) + h));
      const rail = (v: number) => {
        const low = deck(v);
        const high = rows(n + 1).map((i) =>
          P(-L + (i / n) * size, v, 4 + 13 * Math.sin((i / n) * Math.PI) ** 0.6),
        );
        draw(
          'girder',
          high,
          low,
          ...rows(n + 1).map((i) => [low[i], high[i]]),
          ...rows(n).map((i) => (i % 2 ? [low[i], high[i + 1]] : [high[i], low[i + 1]])),
        );
      };
      boxes('wall', [
        [-L - 3, 0, 9, 24, 3],
        [L + 3, 0, 9, 24, 3],
      ]);
      rail(-wide);
      fill('steelwork r', [...deck(wide), ...deck(wide, -4).reverse()]);
      fill('steelwork t', [...deck(-wide), ...deck(wide).reverse()]);
      const mid = deck(0, 0.6);
      draw('halo', mid);
      draw('ray', mid);
      rail(wide);
    },
  };
  const drawScene = scenes[kind];
  if (!drawScene) return null;
  drawScene();
  return parts;
};
