/* One island: from its short description in src/map/geography.ts to the shapes of its slabs, plants, circuits and buildings. */
import { TILT, type Island, type Pt } from '../../src/map/geography.ts';
import { aliveIn, around, type Alive } from './alive.ts';
import { drawObject, poly } from './objects.ts';
import {
  CELL,
  W,
  H,
  GW,
  GH,
  type Ring,
  area,
  inside,
  simplify,
  blur,
  outline,
  cut,
  n1,
  at,
  line,
  shape,
  faces,
  bend,
  dot,
  apart,
  curve,
} from './outlines.ts';
import { fbm, hash, noise, rnd } from './random.ts';
import { FOOT, scene } from './scenery.ts';

/** The eight directions a circuit line can take. */
const DIR = Array.from(
  { length: 8 },
  (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)] as Pt,
);
/** Everything src/map/terrain.ts needs to draw one island. */
export const buildIsland = (I: Island) => {
  /** The terraces under the scenes: where a point lies on each, and how far it is from its rounded edge (below 0: on it). */
  const terraces = (I.things ?? []).flatMap(([kind, x, y, size, level, turn = I.turn]) => {
    const foot = FOOT[kind]?.(size);
    if (!foot) return [];
    const [w, d, ahead = 0] = foot;
    const a = (turn * Math.PI) / 180;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const r = 13;
    const cliff = kind === 'hall' || kind === 'archive';
    return [
      {
        w,
        cliff,
        level,
        mid: [x - ahead * s, y + ahead * c] as Pt,
        local: (px: number, py: number): Pt => [(px - x) * c + (py - y) * s, (py - y) * c - (px - x) * s],
        off: (px: number, py: number) => {
          const u = Math.abs((px - x) * c + (py - y) * s) - w / 2 + r;
          const v = Math.abs((py - y) * c - (px - x) * s - ahead) - d / 2 + r;
          return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - r;
        },
      },
    ];
  });
  /** The coast runs along the front of a hall in the cliff. */
  const shore = (v: number, x: number, y: number) =>
    terraces.reduce((l, t) => {
      if (!t.cliff) return l;
      const [a, b] = t.local(x, y);
      const beside = t.w / 2 - Math.abs(a);
      return beside < -34
        ? l
        : b > 0
          ? Math.min(l, (6 - b) / 60)
          : b > -70
            ? Math.max(l, Math.min(6 - b, beside + 40) / 60)
            : l;
    }, v);
  const [rx, ry] = I.radius;
  const whole = (x: number, y: number) =>
    shore(
      1 -
        (Math.abs(x / rx) ** 2.3 + Math.abs(y / ry) ** 2.3) +
        fbm(x / 130 + I.seed * 7, y / 130 + I.seed) * I.rough * 1.5 -
        0.12 -
        (I.bays ?? []).reduce(
          (s, [bx, by, r, k]) => s + k * Math.exp(-((x - bx) ** 2 + (y - by) ** 2) / (r * r)),
          0,
        ),
      x,
      y,
    );
  const land = (x: number, y: number) =>
    whole(x, y) - (I.rift ? I.rift.depth * Math.exp(-((apart(I.rift.line, x, y) / I.rift.width) ** 2)) : 0);
  const raw = (x: number, y: number) => {
    let h = 0.1 + fbm(x / 95 + I.seed, y / 95 + 40) * 0.22;
    for (const [hx, hy, r, k] of I.hills) h += k * Math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / (r * r));
    if (I.peak) {
      const [px, py, r, k] = I.peak;
      const dx = x - px;
      const dy = (y - py) * 1.15;
      const d = Math.hypot(dx, dy) / r;
      const a = Math.atan2(dy, dx);
      const ridge = Math.abs(Math.sin(a * 2.5 + 0.7 + fbm(x / 80, y / 80) * 1.2));
      h = Math.max(h, k * Math.max(0, 1 - d * (0.82 + ridge * 0.5)) ** 1.32 + 0.08);
    }
    return h * Math.max(0, Math.min(1, 0.05 + land(x, y) / 0.26));
  };
  /** Level ground under the buildings and the carving: middle, half width, half depth, height. */
  const flats: number[][] = [];
  if (I.blocks.length) {
    const xs = I.blocks.map((b) => b[0]);
    const ys = I.blocks.map((b) => b[1]);
    const x = (Math.min(...xs) + Math.max(...xs)) / 2;
    const y = (Math.min(...ys) + Math.max(...ys)) / 2;
    const pad = 34 + Math.max(...I.blocks.map((b) => Math.max(b[2], b[3]))) / 2;
    flats.push([
      x,
      y,
      ((Math.max(...xs) - Math.min(...xs)) / 2) * 1.25 + pad,
      ((Math.max(...ys) - Math.min(...ys)) / 2) * 1.25 + pad,
      raw(x, y),
    ]);
  }
  if (I.carving) flats.push([I.carving.x, I.carving.y, 215, 30, raw(I.carving.x, I.carving.y)]);
  /** Every terrace is one slab of the island: the one that is there by nature, or the one asked for. */
  const shelves = terraces.map((t) => ({
    ...t,
    at:
      ((t.level ?? Math.max(0, Math.min(I.levels - 1, Math.floor(raw(...t.mid) * I.levels)))) + 0.55) /
      I.levels,
  }));
  const height = (x: number, y: number) => {
    let h = raw(x, y);
    for (const [fx, fy, a, b, f] of flats) {
      const t = Math.max(0, Math.min(1, (1.5 - Math.hypot((x - fx) / a, (y - fy) / b)) / 0.5));
      h += (f - h) * t * t * (3 - 2 * t);
    }
    for (const t of shelves) {
      const k = Math.max(0, Math.min(1, 1 - t.off(x, y) / 18));
      if (t.cliff && t.local(x, y)[1] > 6 && Math.abs(t.local(x, y)[0]) < t.w / 2 + 16) return 0;
      h += (t.at - h) * k * k * (3 - 2 * k);
    }
    return h;
  };
  const grid = (f: (x: number, y: number) => number) =>
    Array.from({ length: GW * GH }, (_, k) =>
      f(((k % GW) + 0.5) * CELL - W / 2, (Math.floor(k / GW) + 0.5) * CELL - H / 2),
    );
  const values = blur(grid(height), 1);
  const coast = cut(blur(blur(grid(land), 4), 3), 0, 5000);
  const base = I.rift ? cut(blur(blur(grid(whole), 4), 3), 0, 5000) : coast; // a gorge does not reach the layers below
  const levelAt = (x: number, y: number) =>
    land(x, y) < 0 ? -1 : Math.max(0, Math.min(I.levels - 1, Math.floor(height(x, y) * I.levels)));
  const lake = (x: number, y: number, pad = 0) =>
    I.lakes.some(([lx, ly, a, b]) => ((x - lx) / (a + pad)) ** 2 + ((y - ly) / (b + pad)) ** 2 < 1);
  const ca = Math.cos((I.turn * Math.PI) / 180);
  const sa = Math.sin((I.turn * Math.PI) / 180);
  const built = (x: number, y: number, pad: number) =>
    I.blocks.some(([bx, by, w, d]) => {
      const u = (x - bx) * ca + (y - by) * sa;
      const v = (y - by) * ca - (x - bx) * sa;
      return Math.abs(u) < w / 2 + pad && Math.abs(v) < d / 2 + pad;
    });

  const levels = Array.from({ length: I.levels }, (_, i) => {
    const rings = i ? cut(values, i / I.levels, 1500) : coast;
    const z = i * I.rise;
    return {
      z,
      top: shape(rings, z),
      faces: rings.length ? faces(rings) : [],
      lines:
        I.peak || (I.levels > 10 && !i)
          ? ''
          : [1 / 3, 2 / 3]
              .flatMap((t) => outline(values, (i + t) / I.levels, 900))
              .map((r) =>
                bend(
                  simplify(r, 1.1).map((p) => at(p, z)),
                  10,
                ),
              )
              .join(''),
      wires: '',
      pads: '',
      trees: '',
      water: '',
      shine: '',
    };
  }).filter((l) => l.top);
  const on = (x: number, y: number) => levels[Math.min(levels.length - 1, Math.max(0, levelAt(x, y)))];

  /** Where a line from back to front at x crosses these outlines: the nearest and the farthest y. */
  const across = (rings: Ring[], x: number) => {
    const y = rings.flatMap((r) =>
      r.flatMap((p, i) => {
        const q = r[(i + 1) % r.length];
        return p[0] < x !== q[0] < x ? [p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0])] : [];
      }),
    );
    return [Math.min(...y), Math.max(...y)];
  };
  /** Fibre and water lie on the slabs, as the slabs were really cut. What a higher slab in front hides is left out. */
  const lift = (x: number, y: number) => {
    const v = values[Math.floor((y + H / 2) / CELL) * GW + Math.floor((x + W / 2) / CELL)] ?? 0;
    return Math.max(0, Math.min(I.levels - 1, Math.floor(v * I.levels))) * I.rise;
  };
  const lay = (points: Pt[]): Pt[] => {
    const z = points.map((p) => lift(p[0], p[1]));
    return points
      .map((p, i): [Pt, boolean] => {
        const s = (z[Math.max(0, i - 1)] + z[i] * 2 + z[Math.min(z.length - 1, i + 1)]) / 4;
        const y = p[1] * TILT - s;
        return [
          at(p, s),
          !Array.from({ length: 16 }, (_, k) => (k + 1) * 5).some(
            (k) => (p[1] + k) * TILT - lift(p[0], p[1] + k) < y - 3,
          ),
        ];
      })
      .filter(([, seen]) => seen)
      .map(([p]) => p);
  };
  const fibres = (I.fibres ?? []).map((l) => curve(l, 14));
  const fibre = fibres
    .map((l) => {
      const [first, ...rest] = simplify(lay(l), 0.5);
      const soft = [first, ...rest].flatMap((p, i, a): Pt[] => {
        const q = a[i + 1];
        return q
          ? [
              [n1(p[0] * 0.75 + q[0] * 0.25), n1(p[1] * 0.75 + q[1] * 0.25)],
              [n1(p[0] * 0.25 + q[0] * 0.75), n1(p[1] * 0.25 + q[1] * 0.75)],
            ]
          : [p];
      });
      return `M${line([first, ...soft])}`;
    })
    .join('');
  const nodes = (I.fibres ?? [])
    .flatMap((l) => l.flatMap((p) => lay([p])))
    .map(dot)
    .join('');

  for (const [x, y, a, b] of I.lakes) {
    const l = on(x, y);
    l.water += shape(
      [
        Array.from({ length: 40 }, (_, i) => {
          const t = (i / 40) * Math.PI * 2;
          const k = 1 + (noise(Math.cos(t) * 2 + I.seed, Math.sin(t) * 2) - 0.5) * 0.5;
          return [x + Math.cos(t) * a * k, y + Math.sin(t) * b * k] as Pt;
        }),
      ],
      l.z,
    );
    // daylight on the water: short strokes along the far left bank, and one further out
    for (const [from, to, k] of [
      [3.35, 4.25, 0.74],
      [3.55, 3.95, 0.56],
      [0.5, 0.95, 0.66],
    ])
      l.shine += `M${line(
        Array.from({ length: 7 }, (_, i) => {
          const t = from + ((to - from) * i) / 6;
          return at([x + Math.cos(t) * a * k, y + Math.sin(t) * b * k], l.z);
        }),
      )}`;
  }
  for (const [x, y, r, n] of I.woods)
    for (let i = 0, tries = 0; i < n * 3 && tries < n * 27; tries++) {
      const a = rnd() * Math.PI * 2;
      const d = r * Math.sqrt(rnd());
      const p: Pt = [x + Math.cos(a) * d * 1.25, y + Math.sin(a) * d];
      if (land(p[0], p[1]) < 0.1 || lake(p[0], p[1], 10) || built(p[0], p[1], 12)) continue;
      i++;
      if (
        I.things?.some(
          ([kind, tx, ty, s, up]) =>
            !up &&
            Math.hypot(p[0] - tx, (p[1] - ty) * 0.8) <
              (kind === 'solar' ? 46 : kind === 'dome' ? s + 12 : 14),
        ) ||
        terraces.some((t) => t.off(p[0], p[1]) < 7) ||
        fibres.some((l) => apart(l, p[0], p[1]) < 10) ||
        (I.stream && apart(I.stream, p[0], p[1]) < 24)
      )
        continue;
      const l = on(p[0], p[1]);
      l.trees += dot(at(p, l.z + 2));
    }
  /** A bus of parallel lines with 45 degree bends. Each line ends in a pad where its slab ends. */
  for (const [x, y, dir, count] of I.circuits) {
    const base = levelAt(x, y);
    const l = levels[Math.max(0, Math.min(base, levels.length - 1))];
    if (!l) continue;
    const u = DIR[dir];
    const v: Pt = [-u[1], u[0]];
    const bend = rnd() < 0.5 ? 1 : 7;
    const w = DIR[(dir + bend) % 8];
    const first = 50 + rnd() * 40;
    const second = 40 + rnd() * 40;
    const side = bend === 1 ? -1 : 1;
    for (let k = 0; k < count; k++) {
      const off = (k - (count - 1) / 2) * 11;
      const shift = side * off * Math.tan(Math.PI / 8);
      let p: Pt = [x + v[0] * off, y + v[1] * off];
      const pts: Pt[] = [p];
      const walk = (d: Pt, far: number) => {
        let q = p;
        for (let s = 6; s <= far; s += 6) {
          const t: Pt = [p[0] + d[0] * s, p[1] + d[1] * s];
          if (levelAt(t[0], t[1]) < base || land(t[0], t[1]) < 0.09 || lake(t[0], t[1], 8)) {
            pts.push(q);
            p = q;
            return false;
          }
          q = t;
        }
        p = [p[0] + d[0] * far, p[1] + d[1] * far];
        pts.push(p);
        return true;
      };
      if (walk(u, first + shift)) if (walk(w, second)) walk(u, 60 + rnd() * 90);
      if (pts.length > 1 && Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) > 30) {
        l.wires += `M${line(pts.map((q) => at(q, l.z)))}`;
        l.pads += dot(at(p, l.z));
      }
    }
  }
  /** A point `u` along and `v` across the grain of the buildings, seen from x, y. */
  const along = (x: number, y: number, u: number, v: number): Pt => [
    x + u * ca - v * sa,
    y + u * sa + v * ca,
  ];
  const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  /** Bands of glass, one for each floor, cut into panes. Some are lit; `hash` decides, so the random trees stay where they are. */
  const glaze = (a: Pt, b: Pt, h: number, key: number) => {
    const out = ['', ''];
    const n = Math.floor((Math.hypot(b[0] - a[0], (b[1] - a[1]) / TILT) - 5) / 8);
    const floors = Math.floor((h - 5) / 8.5);
    for (let f = 0; f < floors; f++)
      for (let i = 0; i < n; i++) {
        const lift = ((f + 0.62) / floors) * (h - 4);
        const p = mix(a, b, 0.08 + (0.84 * (i + 0.14)) / n);
        const q = mix(a, b, 0.08 + (0.84 * (i + 0.86)) / n);
        out[+(hash(key + i * 3.7, f * 5.3 + key) > 0.52)] += poly([
          [p[0], p[1] - lift + 1.8],
          [q[0], q[1] - lift + 1.8],
          [q[0], q[1] - lift - 1.8],
          [p[0], p[1] - lift - 1.8],
        ]);
      }
    return out;
  };
  /** Solar panels on four corners: the glass, and the lines between the cells. */
  const cells = (q: Pt[], n: number, m: number) => [
    poly(q),
    [
      ...Array.from({ length: n - 1 }, (_, i) => [
        mix(q[0], q[1], (i + 1) / n),
        mix(q[3], q[2], (i + 1) / n),
      ]),
      ...Array.from({ length: m - 1 }, (_, i) => [
        mix(q[0], q[3], (i + 1) / m),
        mix(q[1], q[2], (i + 1) / m),
      ]),
    ]
      .map((l) => `M${line(l)}`)
      .join(''),
  ];
  /** Neighbours in the same colour become one shape. */
  const merge = (parts: [string, string][]) =>
    parts.reduce<[string, string][]>(
      (l, [c, d]) => (l.at(-1)?.[0] === c ? [...l.slice(0, -1), [c, l.at(-1)![1] + d]] : [...l, [c, d]]),
      [],
    );
  /** Each thing is a few shapes, back to front, as [class, path]. */
  const things = (I.things ?? []).map(([kind, x, y, s, up = 0, turned]) => {
    const mid = terraces.find((t) => t.local(x, y).every((v) => !v))?.mid ?? [x, y];
    const whole = scene(kind, x, y, on(mid[0], mid[1]).z + (FOOT[kind] ? 0 : up), s, turned ?? I.turn);
    if (whole) return { y, parts: merge(whole) };
    const z = on(x, y).z + up;
    const o = at([x, y], z);
    const rel = (p: Pt[]) => p.map(([a, b]): Pt => [o[0] + a, o[1] + b]);
    if (kind !== 'solar') return { y: y + (up ? 0.5 : 0), parts: merge(drawObject(kind, { x, y, s, rel })) };

    const parts: [string, string][] = [];
    for (let i = 0; i < s; i++) {
      const v = (i - (s - 1) / 2) * 25;
      const low = [along(x, y, -32, v + 8), along(x, y, 32, v + 8)];
      const high = [along(x, y, 32, v - 8), along(x, y, -32, v - 8)];
      const [face, grid] = cells([...low.map((p) => at(p, z + 1)), ...high.map((p) => at(p, z + 11))], 6, 2);
      parts.push(
        [
          'dim',
          poly(
            [
              along(x, y, -30, v + 6),
              along(x, y, 36, v + 6),
              along(x, y, 36, v - 9),
              along(x, y, -30, v - 9),
            ].map((p) => at(p, z)),
          ),
        ],
        ['panel', face],
        ['cells', grid],
      );
    }
    return { y: y + (up ? 0.5 : 0), parts: merge(parts) };
  });
  const blocks: {
    y: number;
    roof: string;
    left: string;
    right: string;
    tiled?: true;
    glass?: string;
    lit?: string;
    panel?: string;
    cells?: string;
  }[] = [];
  for (const it of [...I.blocks].sort((a, b) => a[1] - b[1])) {
    const [x, y, w, d, h, from = 0, slope] = it;
    const z = on(x, y).z + from;
    const corners = (k: number) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([u, v]): Pt => [
        x + ((u * w * ca - v * d * sa) * k) / 2,
        y + ((u * w * sa + v * d * ca) * k) / 2,
      ]);
    const c = corners(1).map((p) => at(p, z));
    const roof = corners(slope ?? 1).map((p) => at(p, z + h));
    const quad = (a: number, b: number) => [roof[a], roof[b], c[b], c[a]];
    const wall = (a: number, b: number) => `M${line(quad(a, b))}Z`;
    // The far sides of a gentle roof can be seen over its top.
    const far =
      slope === undefined
        ? ''
        : [
            [0, 1],
            [I.turn > 0 ? 3 : 1, I.turn > 0 ? 0 : 2],
          ]
            .filter(([a, b]) => area(quad(a, b)) < 0)
            .map(([a, b]) => wall(a, b))
            .join('');
    // Blocks are painted back to front, so each one is written as one group: roof, lit wall, dark wall.
    const block = {
      y,
      roof: far + `M${line(roof)}Z`,
      left: I.turn > 0 ? wall(3, 2) : wall(0, 3),
      right: I.turn > 0 ? wall(2, 1) : wall(3, 2),
    };
    if (slope !== undefined || from) {
      blocks.push(slope === undefined ? block : { ...block, tiled: true });
      continue;
    }
    const [near, side] =
      I.turn > 0
        ? [
            [3, 2],
            [2, 1],
          ]
        : [
            [0, 3],
            [3, 2],
          ];
    const [a, b] = [near, side].map(([p, q], i) => glaze(c[p], c[q], h, x + y * 1.7 + i * 11));
    const glass = a[0] + b[0];
    const lit = a[1] + b[1];
    const [panel, grid] = I.solar?.includes(I.blocks.indexOf(it))
      ? cells(
          corners(0.76).map((p) => at(p, z + h)),
          Math.max(2, Math.round(w / 11)),
          Math.max(2, Math.round(d / 11)),
        )
      : [];
    blocks.push({
      ...block,
      ...(glass && { glass }),
      ...(lit && { lit }),
      ...(panel && { panel, cells: grid }),
    });
  }

  const scaled = (k: number) => base.map((r) => r.map(([x, y]) => [x * k, y * k] as Pt));
  const plate = (k: number, z: number) => {
    const r = scaled(k);
    return { top: shape(r, z), faces: faces(r) };
  };
  /** Contacts along the front edge of the circuit layer. */
  let wires = '';
  let pads = '';
  const contacts: Pt[][] = [];
  const edge = scaled(0.955)[0];
  const turn = Math.sign(area(edge));
  let walked = 0;
  let groups = 0;
  let last = 1e9;
  const x0 = 60; // the lines lean towards this middle and never cross
  edge.forEach((p, i) => {
    const q = edge[(i + 1) % edge.length];
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const L = Math.hypot(dx, dy);
    const nx = (turn * dy) / L;
    const ny = (turn * -dx) / L;
    walked += L;
    if (
      ny < 0.62 ||
      walked < 14 ||
      Math.abs(p[0] - last) < 13 ||
      Math.abs(p[0] - x0) < 24 ||
      (I.rift && apart(I.rift.line, p[0], p[1]) < 74)
    )
      return;
    walked = 0;
    last = p[0];
    if (++groups % 9 > 5) return; // lines come in groups of six, with a gap between
    const a: Pt = [p[0] - nx * 9, p[1] - ny * 26];
    const lean = a[0] < x0 ? 1 : -1;
    const b: Pt = [a[0], a[1] - 34];
    pads += dot(at(a, -84));
    const wire = [at(a, -84), at(b, -84), at([b[0] + lean * 60, b[1] - 60], -84)];
    wires += `M${line(wire)}`;
    contacts.push(wire);
  });
  /** For the cables (src/map/routes.ts): the skyline of the island, and a socket at each end of its circuit layer. */
  const rim = Array.from({ length: 19 }, (_, i) => i * 40 - 360).map((x) => [
    x,
    Math.round(
      Math.min(
        ...levels.map((l, i) => across(i ? cut(values, i / I.levels, 1500) : coast, x)[0] * TILT - l.z),
      ),
    ),
  ]);
  const ports = [-1, 1].map((side) => {
    const x =
      0.9 *
      (side < 0 ? Math.min(...coast.flat().map((p) => p[0])) : Math.max(...coast.flat().map((p) => p[0])));
    return at([x, across([edge], x)[1]], -84);
  });
  /** The circuit lines nearest to each socket, as far as the land above lets them be seen. They light up when something arrives there. */
  const brink = coast.map((r) => r.map((p) => at(p, 0)));
  const hidden = ([x, y]: Pt) => [0, 10, 20, 31].some((down) => brink.some((r) => inside(r, x, y - down)));
  const sparks = ports.map(([x]): Alive => {
    const lines = [...contacts]
      .sort((a, b) => Math.abs(a[0][0] - x) - Math.abs(b[0][0] - x))
      .slice(0, 3)
      .map(([a, b, c]) => {
        const way = [0, 0.25, 0.5, 0.75, 1].map((t): Pt => [
          n1(b[0] + (c[0] - b[0]) * t),
          n1(b[1] + (c[1] - b[1]) * t),
        ]);
        const end = way.findIndex(hidden);
        return [a, ...(hidden(b) ? [[a[0], n1(a[1] - 6)] as Pt] : end < 0 ? way : way.slice(0, end))];
      });
    return ['spark', ...around(lines.flat(), 2), lines.map((l) => `M${line(l)}`).join('')] as Alive;
  });
  /** Water runs over the slabs and falls onto the circuit layer. */
  const stream =
    I.stream &&
    (() => {
      const mouth = I.stream[I.stream.length - 1][0];
      const run = curve([...I.stream, [mouth, across(coast, mouth)[1] - 2]], 10);
      const wide = (i: number) => 7 + (9 * i) / run.length;
      const end = run[run.length - 1];
      const edge = [...lay(run)];
      const last = edge[edge.length - 1];
      const foot = last[1] + 84 - end[1] * 0.045 * TILT - 8;
      const k = wide(run.length);
      const sideways = (l: Pt[], f: (i: number) => number) => l.map((p, i): Pt => [n1(p[0] + f(i)), p[1]]);
      const left = [...sideways(edge, (i) => -wide(i)), [n1(last[0] - k * 1.15), n1(foot)] as Pt];
      const right = [...sideways(edge, wide), [n1(last[0] + k * 1.15), n1(foot)] as Pt];
      const pool = (r: number) =>
        `M${line(
          Array.from({ length: 26 }, (_, i) => {
            const a = (i / 26) * Math.PI * 2;
            return [n1(last[0] + Math.cos(a) * r), n1(foot + Math.sin(a) * r * 0.42)] as Pt;
          }),
        )}Z`;
      return {
        pool: pool(46),
        body: `M${line([...left, ...right.reverse()])}Z`,
        foam: pool(25),
        streaks:
          [-0.6, -0.15, 0.25, 0.65]
            .map(
              (t, i) =>
                `M${line([
                  [n1(last[0] + t * k), n1(last[1] + 2 + i * 3)],
                  [n1(last[0] + t * k * 1.1), n1(foot - 6 - (i % 2) * 14)],
                ])}`,
            )
            .join('') + [-0.4, 0.4].map((t) => `M${line(sideways(edge, (i) => t * wide(i)))}`).join(''),
      };
    })();
  /** Light in the depth of the gorge. */
  const rift =
    I.rift &&
    (() => {
      const l = curve(I.rift.line, 8).filter(([x, y]) => {
        const [a, b] = across([edge], x);
        return y > a && y < b;
      });
      const w = (r: number, i: number) => r * (0.82 + 0.18 * Math.sin(i * 0.55));
      const band = (r: number) =>
        `M${line([...l.map(([x, y], i) => at([x - w(r, i), y], -84)), ...l.map(([x, y], i) => at([x + w(r, i + 4), y], -84)).reverse()])}Z`;
      return [band(44), band(24), band(8)];
    })();
  const xs = coast.flat().map((p) => p[0]);
  const ys = coast.flat().map((p) => p[1] * TILT);
  const left = coast.flat().reduce((a, b) => (b[0] < a[0] ? b : a));
  const right = coast.flat().reduce((a, b) => (b[0] > a[0] ? b : a));
  const top = Math.min(Math.min(...ys), ...(I.peak ? [I.peak[1] * TILT - I.levels * I.rise] : []));
  const marks = ([k, z]: [number, number], [x, y]: Pt) => at([x * k, y * k], z);
  const standing = [...blocks, ...things].sort((a, b) => a.y - b.y).map(({ y, ...b }) => b);
  return {
    rim,
    ports,
    sparks,
    box: [Math.min(...xs), top, Math.max(...xs), Math.max(...ys) + 136].map(Math.round),
    levels: levels.map((l) => Object.fromEntries(Object.entries(l).filter(([, v]) => v !== ''))),
    plates: [{ ...plate(0.955, -84), wires, pads }, plate(0.86, -136)],
    blocks: standing,
    alive: aliveIn(standing),
    ties: [left, right]
      .map((p) => `M${line([at(p, -30), marks([0.955, -84], p), marks([0.86, -136], p)])}`)
      .join(''),
    ...(fibre && { fibre, nodes }),
    ...(stream && { stream }),
    ...(rift && { rift }),
    ...(I.tags && {
      tags: I.tags.map(({ text, role, x, y, up, to }) => ({
        text,
        role,
        at: at([x, y], (land(x, y) < 0 ? 0 : on(x, y).z) + up),
        to,
      })),
    }),
    place: at([I.place.x, I.place.y], on(I.place.x, I.place.y).z),
    carving: I.carving && at([I.carving.x, I.carving.y], on(I.carving.x, I.carving.y).z),
  };
};
