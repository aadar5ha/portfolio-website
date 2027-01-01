import { ISLANDS } from './geography';
import { LAYOUTS, type LayoutName } from './layout';
import { PLANS } from './terrain';

/** A bend, the slope of a slanted run (the ground is tipped just as much), and how far above an island its cable turns down. */
const BEND = 36;
const SLOPE = 0.36;
const ABOVE = 64;
type Spot = [x: number, y: number];
export interface Cable {
  d: string;
  from: Spot;
  /** The side of the island it leaves from: 0 left, 1 right. */
  socket: 0 | 1;
  length: number;
  frames: Keyframe[];
}

/** Where a cable goes in behind an island: as near as possible to 280 from the middle, but never through the name on its hill. */
const entry = (i: number, side: number): Spot => {
  const [x] = PLANS[i].place;
  const clear = PLANS[i].rim.filter(
    ([at]) => at * side > 150 && (ISLANDS[i].flag || at < x - 20 || at > x + 180),
  );
  return (clear.sort((a, b) => Math.abs(Math.abs(a[0]) - 280) - Math.abs(Math.abs(b[0]) - 280))[0] ??
    PLANS[i].rim[0]) as Spot;
};

/** From a socket on one circuit layer, beside the words, and in behind the next island. On phones the words stand on the left, so every cable runs on the right. */
const lay = (name: LayoutName): Cable[] =>
  LAYOUTS[name].islands.slice(1).map((b, i) => {
    const a = LAYOUTS[name].islands[i];
    const side = name === 'wide' ? Math.sign(b.x - a.x) : 1;
    const socket = side < 0 ? 0 : 1;
    const port = PLANS[i].ports[socket];
    const [ex, ey] = entry(i + 1, side);
    const from: Spot = [a.x + port[0] * a.s, a.y + port[1] * a.s];
    const end: Spot = [b.x + ex * b.s, b.y + ey * b.s];
    const fall = Math.abs(end[0] - from[0]) * SLOPE;
    // On wide screens the way to Sagarmatha leads over the summit, so it stays above the flag.
    const over =
      name === 'wide' && ISLANDS[i + 1].flag ? b.y + (PLANS[i + 1].box[1] - 110) * b.s + fall : Infinity;
    const turn = Math.min(end[1] - ABOVE, over);
    const corners: Spot[] = [
      [from[0], turn - fall],
      [end[0], turn],
    ];
    const stops: Spot[] = [from];
    let d = `M${from}`;
    let last = from;
    corners.forEach((c, k) => {
      const next = corners[k + 1] ?? end;
      const near = (p: Spot): Spot => {
        const l = Math.hypot(p[0] - c[0], p[1] - c[1]);
        const t = Math.min(BEND, l / 2) / l;
        return [c[0] + (p[0] - c[0]) * t, c[1] + (p[1] - c[1]) * t];
      };
      const p = near(last);
      const q = near(next);
      d += `L${p}Q${c} ${q}`;
      for (let t = 0; t <= 1; t += 1 / 6)
        stops.push([0, 1].map((v) => p[v] * (1 - t) ** 2 + 2 * c[v] * t * (1 - t) + q[v] * t * t) as Spot);
      last = c;
    });
    stops.push(end);
    const run = stops.map((p, k) => (k ? Math.hypot(p[0] - stops[k - 1][0], p[1] - stops[k - 1][1]) : 0));
    const length = run.reduce((s, l) => s + l, 0);
    let gone = 0;
    const frames: Keyframe[] = stops.map((p, k) => {
      gone += run[k];
      const [u, v] = k < stops.length - 1 ? [p, stops[k + 1]] : [stops[k - 1], p];
      return {
        offset: Math.min(1, gone / length),
        transform: `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) rotate(${((Math.atan2(v[1] - u[1], v[0] - u[0]) * 180) / Math.PI).toFixed(1)}deg)`,
      };
    });
    // A packet lights up as it leaves the socket and is gone before the next island begins.
    frames.push(
      { offset: 0, opacity: 0 },
      { offset: 26 / length, opacity: 1 },
      { offset: 1 - 50 / length, opacity: 1 },
      { offset: 1 - 14 / length, opacity: 0 },
      { offset: 1, opacity: 0 },
    );
    return {
      d: `${d}L${end[0]} ${end[1] + 50}`,
      from,
      socket,
      length,
      frames: frames.sort((p, q) => (p.offset as number) - (q.offset as number)),
    };
  });

const laid: Partial<Record<LayoutName, Cable[]>> = {};
/** Worked out once, and only for the layout a visitor sees. */
export const cablesOf = (name: LayoutName) => (laid[name] ??= lay(name));
