/* Things that stand on the ground without a terrace: wind turbine, radio mast, dish, dome and helipad. */
import { TILT, type Pt, type Thing } from '../../src/map/geography.ts';
import { dot, line } from './outlines.ts';
import { hash } from './random.ts';
import type { Part } from './scenery.ts';

export const poly = (points: Pt[]) => `M${line(points)}Z`;

/** What an object needs to draw itself: its place on the map, its size, and `rel`, which moves points from around 0, 0 to where it stands. */
interface Spot {
  x: number;
  y: number;
  s: number;
  rel: (points: Pt[]) => Pt[];
}

const oval = (rel: Spot['rel'], r: number, k = TILT, n = 22) =>
  rel(
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;

      return [Math.cos(a) * r, Math.sin(a) * r * k] as Pt;
    }),
  );
const turbine = ({ x, y, s, rel }: Spot): Part[] => {
  const hub: Pt = [0, -s];
  const from = hash(x, y) * 2;
  return [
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
      'rotor',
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
  ];
};

const mast = ({ s, rel }: Spot): Part[] => {
  const leg = s * 0.11;
  const n = Math.round(s / 9);
  const brace = Array.from({ length: n + 1 }, (_, i): Pt => [
    leg * (1 - i / n) * (i % 2 ? 1 : -1),
    (-s * i) / n,
  ]);
  return [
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
    ['pad beacon', dot(rel([[0, -s - 1]])[0])],
  ];
};

const dish = ({ s, rel }: Spot): Part[] => {
  const c: Pt = [0, -s * 1.15];
  const turn = -0.62;
  const ring = (k: number) =>
    Array.from({ length: 20 }, (_, i): Pt => {
      const a = (i / 20) * Math.PI * 2;
      const u = Math.cos(a) * s * k * 0.62;
      const v = Math.sin(a) * s * k;
      return [c[0] + u * Math.cos(turn) - v * Math.sin(turn), c[1] + u * Math.sin(turn) + v * Math.cos(turn)];
    });
  const tip: Pt = [c[0] + s * 0.72, c[1] - s * 0.52];
  return [
    ['steel', `M${line(rel([[-s * 0.32, 0], c, [s * 0.32, 0]]))}`],
    ['bowl', poly(rel(ring(1)))],
    ['inner', poly(rel(ring(0.72)))],
    ['steel', `M${line(rel([c, tip]))}`],
    ['pad', dot(rel([tip])[0])],
  ];
};

const dome = ({ s, rel }: Spot): Part[] => {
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
  return [
    ['dim', poly(oval(rel, s * 1.14))],
    ['bubble', poly(rel(skin))],
    [
      'ribs',
      [0.12, 0.31, 0.5, 0.69, 0.88].map((k) => arc(7, (t) => ball(k * Math.PI, (t * Math.PI) / 2))).join('') +
        [0.3, 0.72].map((b) => arc(12, (t) => ball(t * Math.PI, b))).join(''),
    ],
  ];
};

const helipad = ({ s, rel }: Spot): Part[] => [
  [
    'mark',
    poly(oval(rel, s)) +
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
  ],
];

const OBJECTS: Partial<Record<Thing[0], (spot: Spot) => Part[]>> = { turbine, mast, dish, dome };

export const drawObject = (kind: Thing[0], spot: Spot) => (OBJECTS[kind] ?? helipad)(spot);
