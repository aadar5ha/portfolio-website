/* Picks the small things on an island that may move: turbine blades, lamps on masts, a few windows and status lights.
   The website draws each one once more as a tiny layer of its own (src/map/Alive.tsx), so the island itself never has to be drawn again. */
import type { Pt } from '../../src/map/geography.ts';
import { inside } from './outlines.ts';
import type { Part } from './scenery.ts';

export type Alive = [
  kind: 'spill' | 'spill cool' | 'rotor' | 'beacon' | 'window' | 'blink' | 'lighthouse' | 'spark',
  x: number,
  y: number,
  w: number,
  h: number,
  d: string,
];
type Box = [x: number, y: number, w: number, h: number];
interface Drawn {
  roof?: string;
  left?: string;
  right?: string;
  lit?: string;
  parts?: Part[];
}

/** See-through or flat on the ground: nothing disappears behind these. */
const THIN = /^(dim|pave|halo-fill|lit|px|lume)/;
const split = (d: string) => d.split(/(?=M)/);
const points = (d: string) =>
  [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]): Pt => [Number(x), Number(y)]);
const round = (n: number) => Math.round(n * 10) / 10;

/** The box around a shape, with a little room for its soft edges. */
export const around = (list: Pt[], room: number) => {
  const xs = list.map((p) => p[0]);
  const ys = list.map((p) => p[1]);
  const [x, y] = [Math.min(...xs) - room, Math.min(...ys) - room];
  return [x, y, Math.max(...xs) + room - x, Math.max(...ys) + room - y].map(round) as Box;
};
/** So many of them, evenly spread over the list, never two side by side. */
const some = <T>(list: T[], n: number) =>
  Array.from({ length: Math.min(n, Math.floor(list.length / 2)) }, (_, i) => {
    const step = list.length / n;
    return list[Math.min(list.length - 1, Math.floor((i + 0.4) * step))];
  });

/** The light a building throws around itself at night: warm from its windows, green where it only has screens. */
const spill = (lit: string[], screens: string[]): Alive[] => {
  const from = lit.length ? lit : screens;
  if (!from.length) return [];
  const [x, y, w, h] = around(from.flatMap(points), 0);
  const wide = Math.max(44, w * 1.5);
  const high = Math.max(34, h * 2.2, wide * 0.42);
  return [
    [
      lit.length ? 'spill' : 'spill cool',
      round(x + w / 2 - wide / 2),
      round(y + h * 0.65 - high / 2),
      round(wide),
      round(high),
      '',
    ],
  ];
};

/** `blocks` from back to front. What stands in front of a window or a light hides it, and then it is not picked. */
export function aliveIn(blocks: Drawn[]): Alive[] {
  const parts = blocks.flatMap((b, house): { name: string; d: string; house: number }[] =>
    b.parts
      ? b.parts.map(([name, d]) => ({ name, d, house }))
      : (['left', 'right', 'roof', 'lit'] as const).flatMap((name) =>
          b[name] ? [{ name, d: b[name], house }] : [],
        ),
  );
  const solid = parts.map(({ name, d }) =>
    THIN.test(name)
      ? []
      : split(d)
          .filter((s) => s.endsWith('Z'))
          .map(points),
  );
  const seen = (shape: string, after: number) => {
    const corners = points(shape);
    const middle = [0, 1].map((k) => corners.reduce((s, p) => s + p[k], 0) / corners.length);
    const spots = [...corners.map((p) => [0, 1].map((k) => p[k] * 0.8 + middle[k] * 0.2)), middle];
    return !solid
      .slice(after + 1)
      .some((shapes) => shapes.some((s) => spots.some(([x, y]) => inside(s, x, y))));
  };

  const found = blocks.flatMap((_, house) => {
    const of = (name: string) => parts.filter((p) => p.house === house && p.name === name).map((p) => p.d);
    return spill(of('lit'), of('px'));
  });
  parts.forEach(({ name, d, house }, i) => {
    if (name === 'rotor') {
      const [hub] = points(d);
      const r = Math.max(...points(d).map(([x, y]) => Math.hypot(x - hub[0], y - hub[1]))) + 1;
      found.push(['rotor', round(hub[0] - r), round(hub[1] - r), round(r * 2), round(r * 2), d]);
    }
    if (name === 'pad beacon') found.push(['beacon', ...around(points(d), 13), '']);
    if (name === 'halo-fill') found.push(['lighthouse', ...around(points(d), 1), d]);
    if (name !== 'lit' && name !== 'px') return;
    const shapes = split(d).filter((s) => seen(s, i));
    const many = name === 'px' ? 4 : blocks[house].parts ? 2 : 1;
    for (const shape of some(shapes, many))
      found.push([name === 'px' ? 'blink' : 'window', ...around(points(shape), 0.4), shape]);
  });
  return found;
}
