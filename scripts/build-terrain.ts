/* Cuts the islands of src/map/geography.ts into layers and draws the contour lines behind them.  Run: npm run terrain */
import { writeFileSync } from 'node:fs';
import { contours } from 'd3-contour';
import { ISLANDS, TILT, type Island, type Pt } from '../src/map/geography.ts';
import type { Faces } from '../src/map/terrain.ts';
import { FOOT, scene } from './scenery.ts';

let seed = 20;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ---------- noise ---------- */
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x: number, y: number) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const f = (t: number) => t * t * (3 - 2 * t);
  const u = f(x - xi);
  const v = f(y - yi);
  return (
    (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) +
    (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v
  );
};
const fbm = (x: number, y: number) =>
  (noise(x, y) * 4 + noise(x * 2.1 + 9, y * 2.1) * 2 + noise(x * 4.3, y * 4.3 + 5)) / 7 - 0.5;

/* ---------- outlines ---------- */
const CELL = 5;
const W = 1100;
const H = 860;
const GW = W / CELL;
const GH = H / CELL;
type Ring = Pt[];
const area = (r: Ring) =>
  r.reduce((s, p, i) => {
    const q = r[(i + 1) % r.length];
    return s + p[0] * q[1] - q[0] * p[1];
  }, 0) / 2;
const soften = (r: Ring): Ring =>
  r.flatMap((p, i) => {
    const q = r[(i + 1) % r.length];
    return [
      [p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25],
      [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75],
    ] as Pt[];
  });
const simplify = (r: Ring, tol: number): Ring => {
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
const blur = (v: number[], n: number) =>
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
const outline = (values: number[], t: number, min: number): Ring[] =>
  contours()
    .size([GW, GH])
    .thresholds([t])(values)[0]
    .coordinates.flat()
    .map((ring) =>
      ring.slice(0, -1).map(([x, y]) => [(x - 0.5) * CELL - W / 2, (y - 0.5) * CELL - H / 2] as Pt),
    )
    .filter((r) => Math.abs(area(r)) > min);
const cut = (values: number[], t: number, min: number): Ring[] =>
  outline(values, t, min).map((r) => simplify(soften(simplify(r, 1.1)), 0.35));

/* ---------- drawing: a point on the plan at height z ---------- */
const n1 = (n: number) => Math.round(n * 10) / 10;
const at = ([x, y]: Pt, z: number): Pt => [n1(x), n1(y * TILT - z)];
const line = (l: readonly Pt[]) => l.map((p) => `${p[0]} ${p[1]}`).join('L');
const shape = (rings: Ring[], z: number) => rings.map((r) => `M${line(r.map((p) => at(p, z)))}Z`).join('');
/** The parts of an outline that face the viewer, sorted by how much of the light from the upper left they catch. src/map/terrain.ts draws the sides from them. */
const faces = (rings: Ring[]): Faces => {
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
const bend = (ring: Ring, per: number) => {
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
const dot = (p: Pt) => `M${p[0]} ${p[1]}h.1`;

/** How far a point is from a line. */
const apart = (l: readonly Pt[], x: number, y: number) =>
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
const curve = (l: readonly Pt[], n: number): Pt[] => [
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

/* ---------- one island ---------- */
const DIR = Array.from(
  { length: 8 },
  (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)] as Pt,
);
const build = (I: Island) => {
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
  const poly = (p: Pt[]) => `M${line(p)}Z`;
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
    const oval = (r: number, k = TILT, n = 22) =>
      rel(
        Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2;
          return [Math.cos(a) * r, Math.sin(a) * r * k] as Pt;
        }),
      );
    const parts: [string, string][] = [];
    if (kind === 'turbine') {
      const hub: Pt = [0, -s];
      const from = hash(x, y) * 2;
      parts.push(
        [
          'dim',
          `M${line(
            rel([
              [0, 0],
              [s * 0.55, s * 0.2],
            ]),
          )}`,
        ],
        [
          'post',
          poly(
            rel([
              [-1.5, 0],
              [-0.7, -s],
              [0.7, -s],
              [1.5, 0],
            ]),
          ),
        ],
        [
          'post',
          [0, 1, 2]
            .map((i) => {
              const a = from + (i * Math.PI * 2) / 3;
              const c = Math.cos(a);
              const t = Math.sin(a);
              const r = s * 0.56;
              return poly(
                rel([
                  [hub[0], hub[1]],
                  [hub[0] + c * r * 0.22 - t * 1.9, hub[1] + t * r * 0.22 + c * 1.9],
                  [hub[0] + c * r, hub[1] + t * r],
                ]),
              );
            })
            .join(''),
        ],
      );
    } else if (kind === 'mast') {
      const leg = s * 0.11;
      const n = Math.round(s / 9);
      const brace = Array.from({ length: n + 1 }, (_, i): Pt => [
        leg * (1 - i / n) * (i % 2 ? 1 : -1),
        (-s * i) / n,
      ]);
      parts.push(
        [
          'steel',
          `M${line(
            rel([
              [-leg, 0],
              [0, -s],
              [leg, 0],
            ]),
          )}M${line(rel(brace))}`,
        ],
        ['pad', dot(rel([[0, -s - 1]])[0])],
      );
    } else if (kind === 'dish') {
      const c: Pt = [0, -s * 1.15];
      const turn = -0.62;
      const ring = (k: number) =>
        Array.from({ length: 20 }, (_, i): Pt => {
          const a = (i / 20) * Math.PI * 2;
          const u = Math.cos(a) * s * k * 0.62;
          const v = Math.sin(a) * s * k;
          return [
            c[0] + u * Math.cos(turn) - v * Math.sin(turn),
            c[1] + u * Math.sin(turn) + v * Math.cos(turn),
          ];
        });
      const tip: Pt = [c[0] + s * 0.72, c[1] - s * 0.52];
      parts.push(
        ['steel', `M${line(rel([[-s * 0.32, 0], c, [s * 0.32, 0]]))}`],
        ['bowl', poly(rel(ring(1)))],
        ['inner', poly(rel(ring(0.72)))],
        ['steel', `M${line(rel([c, tip]))}`],
        ['pad', dot(rel([tip])[0])],
      );
    } else if (kind === 'dome') {
      const ball = (a: number, b: number): Pt => [
        Math.cos(b) * Math.cos(a) * s,
        Math.cos(b) * Math.sin(a) * s * TILT - Math.sin(b) * s * 0.92,
      ];
      const arc = (n: number, f: (t: number) => Pt) =>
        `M${line(rel(Array.from({ length: n + 1 }, (_, i) => f(i / n))))}`;
      const skin = [
        ...Array.from({ length: 13 }, (_, i): Pt => [
          Math.cos((i / 12) * Math.PI) * s,
          Math.sin((i / 12) * Math.PI) * s * TILT,
        ]),
        ...Array.from({ length: 11 }, (_, i): Pt => [
          -Math.cos(((i + 1) / 12) * Math.PI) * s,
          -Math.sin(((i + 1) / 12) * Math.PI) * s * 0.98,
        ]),
      ];
      parts.push(
        ['dim', poly(oval(s * 1.14))],
        ['bubble', poly(rel(skin))],
        [
          'ribs',
          [0.12, 0.31, 0.5, 0.69, 0.88]
            .map((k) => arc(7, (t) => ball(k * Math.PI, (t * Math.PI) / 2)))
            .join('') + [0.3, 0.72].map((b) => arc(12, (t) => ball(t * Math.PI, b))).join(''),
        ],
      );
    } else if (kind === 'solar') {
      for (let i = 0; i < s; i++) {
        const v = (i - (s - 1) / 2) * 25;
        const low = [along(x, y, -32, v + 8), along(x, y, 32, v + 8)];
        const high = [along(x, y, 32, v - 8), along(x, y, -32, v - 8)];
        const [face, grid] = cells(
          [...low.map((p) => at(p, z + 1)), ...high.map((p) => at(p, z + 11))],
          6,
          2,
        );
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
    } else
      parts.push([
        'mark',
        poly(oval(s)) +
          `M${line(
            rel([
              [-s * 0.34, 0],
              [s * 0.34, 0],
            ]),
          )}M${line(
            rel([
              [0, -s * 0.34 * TILT],
              [0, s * 0.34 * TILT],
            ]),
          )}`,
      ]);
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
    wires += `M${line([at(a, -84), at(b, -84), at([b[0] + lean * 60, b[1] - 60], -84)])}`;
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
  return {
    rim,
    ports,
    box: [Math.min(...xs), top, Math.max(...xs), Math.max(...ys) + 136].map(Math.round),
    levels: levels.map((l) => Object.fromEntries(Object.entries(l).filter(([, v]) => v !== ''))),
    plates: [{ ...plate(0.955, -84), wires, pads }, plate(0.86, -136)],
    blocks: [...blocks, ...things].sort((a, b) => a.y - b.y).map(({ y, ...b }) => b),
    ties: [left, right]
      .map((p) => `M${line([at(p, -30), marks([0.955, -84], p), marks([0.86, -136], p)])}`)
      .join(''),
    ...(fibre && { fibre, nodes }),
    ...(stream && { stream }),
    ...(rift && { rift }),
    ...(I.tags && {
      tags: I.tags.map(({ text, x, y, up, to }) => ({
        text,
        at: at([x, y], (land(x, y) < 0 ? 0 : on(x, y).z) + up),
        to,
      })),
    }),
    place: at([I.place.x, I.place.y], on(I.place.x, I.place.y).z),
    carving: I.carving && at([I.carving.x, I.carving.y], on(I.carving.x, I.carving.y).z),
  };
};

/** The same path written as steps from point to point, which is shorter. Counted in tenths, so no rounding error builds up. */
const short = (d: string) => {
  let x = 0;
  let y = 0;
  let out = '';
  for (const [, c, rest] of d.matchAll(/([MLZ])([^MLZ]*)/g)) {
    if (c === 'Z') {
      out += 'z';
      continue;
    }
    const [nx, ny] = rest
      .trim()
      .split(' ')
      .map((v) => Math.round(+v * 10));
    const t = (v: number) => String(v / 10).replace(/^(-?)0\./, '$1.');
    if (c === 'M') out += `M${t(nx)} ${t(ny)}`;
    else {
      const a = t(nx - x);
      const b = t(ny - y);
      out += `${/l[^Mz]*$/.test(out) ? (a[0] === '-' ? '' : ' ') : 'l'}${a}${b[0] === '-' ? '' : ' '}${b}`;
    }
    x = nx;
    y = ny;
  }
  return out;
};
/** Trees and pads: from dot to dot, top to bottom. */
const dots = (d: string) => {
  let x = 0;
  let y = 0;
  let out = '';
  const t = (v: number) => String(v / 10).replace(/^(-?)0\./, '$1.');
  for (const [a, b] of [...d.matchAll(/M(\S+) ([^h]+)h/g)]
    .map((m) => [Math.round(+m[1] * 10), Math.round(+m[2] * 10)])
    .sort((p, q) => p[1] - q[1] || p[0] - q[0])) {
    out += `m${t(a - x)}${b < y ? '' : ' '}${t(b - y)}h.1`;
    x = a + 1;
    y = b;
  }
  return out;
};
const islands = ISLANDS.map(build);
const out = JSON.stringify(islands, (_, v) =>
  typeof v !== 'string' || !/^M[-.\d]/.test(v) || v.includes('q') ? v : v.includes('h') ? dots(v) : short(v),
);
writeFileSync(new URL('../src/map/generated/terrain.json', import.meta.url), out);
console.log(
  `terrain.json ${(out.length / 1024).toFixed(0)} KB · ${islands.map((i) => i.levels.length).join(', ')} layers`,
);

/* ---------- the chart behind the islands: contour lines of an open country, on a tile that repeats without a seam ---------- */
seed = 1663057821; // the background stays as it is, whatever happens on the islands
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
const chart = `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}" fill="none" stroke="#748785"><path stroke-opacity=".27" d="${lines[0]}"/><path stroke-opacity=".45" stroke-width="1.4" d="${lines[1]}"/></svg>`;
writeFileSync(new URL('../src/map/generated/contours.svg', import.meta.url), chart);
console.log(`contours.svg ${(chart.length / 1024).toFixed(0)} KB`);
