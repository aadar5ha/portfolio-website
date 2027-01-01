import saved from './generated/terrain.json';

/** Runs of an outline that face the viewer, for each of the three shades of the light: first point, number of points, first point, … */
export type Faces = number[][];
interface Saved {
  z: number;
  top: string;
  faces: Faces;
  wires?: string;
  pads?: string;
  trees?: string;
  water?: string;
  lines?: string;
  shine?: string;
}
interface Plate {
  top: string;
  faces: Faces;
  wires?: string;
  pads?: string;
}
export type Block =
  | {
      roof: string;
      left: string;
      right: string;
      tiled?: true;
      glass?: string;
      lit?: string;
      panel?: string;
      cells?: string;
      parts?: undefined;
    }
  | { parts: [name: string, d: string][] };
/** What it is, its box, its shape. */
export type Moving = [kind: string, x: number, y: number, w: number, h: number, d: string];
interface Shared {
  rim: number[][];
  ports: number[][];
  box: number[];
  blocks: Block[];
  ties: string;
  place: number[];
  carving?: number[];
  fibre?: string;
  nodes?: string;
  stream?: Record<'pool' | 'body' | 'foam' | 'streaks', string>;
  rift?: string[];
  /** Small things that move, each drawn as a layer of its own. */
  alive: Moving[];
  /** The circuit lines beside the left and the right socket. */
  sparks: Moving[];
  tags?: { text: string; role: string; at: number[]; to: number[] }[];
}

/** How far the sides reach down: the lowest slab, the slabs above it (each island has its own), the layers underneath. */
const SLAB = 30;
const PLATE = 7;
/** Numbers are kept in tenths, so no rounding error builds up. The same few steps return all the time, so each is written once. */
const words: Record<number, string> = {};
const word = (v: number) => (words[v] ??= (v < 0 ? '' : ' ') + v / 10);
/**
 * The sides of a slab are its outline once more, a little lower. They are worked out here, so visitors do not download them.
 * This runs before the first picture, on slow phones too, which is why it reads the outline letter by letter.
 */
const sides = (top: string, faces: Faces, thick: number) => {
  const xs: number[] = [];
  const ys: number[] = [];
  const first: number[] = [];
  const size: number[] = []; // every point of every ring
  let x = 0;
  let y = 0;
  let ring = 0;
  let value = 0;
  let sign = 1;
  let digits = false;
  let point = false;
  let second = false;
  for (let i = 0; i <= top.length; i++) {
    const c = i < top.length ? top.charCodeAt(i) : 77;
    if (c >= 48 && c <= 57) {
      value = value * 10 + c - 48;
      digits = true;
      continue;
    }
    if (c === 46) {
      point = true;
      continue;
    }
    if (digits) {
      const v = sign * (point ? value : value * 10);
      value = 0;
      sign = 1;
      digits = point = false;
      if (second) {
        y += v;
        first.push(ring);
        xs.push(x);
        ys.push(y);
      } else x += v;
      second = !second;
    }
    if (c === 45) sign = -1;
    else if (c === 77) {
      for (let k = ring; k < xs.length; k++) size.push(xs.length - ring);
      ring = xs.length;
      x = y = 0;
    }
  }
  return faces.map((runs) => {
    let d = '';
    for (let r = 0; r < runs.length; r += 2) {
      const n = size[runs[r]];
      const base = first[runs[r]];
      let at = runs[r];
      let back = '';
      d += `M${word(xs[at])}${word(ys[at])}l`;
      for (let i = 1; i < runs[r + 1]; i++) {
        const to = at + 1 < base + n ? at + 1 : base;
        const dx = xs[to] - xs[at];
        const dy = ys[to] - ys[at];
        d += word(dx) + word(dy);
        back = word(-dx) + word(-dy) + back;
        at = to;
      }
      d += ` 0${word(thick * 10)}${back}z`;
    }
    return d;
  });
};

type SavedLand = Shared & { levels: Saved[]; plates: Plate[] };
export type Land = Shared & {
  levels: (Omit<Saved, 'faces'> & { sides: string[] })[];
  plates: (Omit<Plate, 'faces'> & { side: string })[];
};

const SAVED = saved as unknown as SavedLand[];
/** Where things are on each island, for the layout and the cables. Costs nothing: no sides are worked out. */
export const PLANS: readonly Pick<Shared, 'box' | 'place' | 'rim' | 'ports' | 'sparks' | 'alive'>[] = SAVED;

const ready: Land[] = [];
const prepare = ({ levels, plates, ...rest }: SavedLand): Land => ({
  ...rest,
  levels: levels.map(({ faces, ...level }, i) => ({
    ...level,
    sides: sides(level.top, faces, i ? levels[1].z : SLAB),
  })),
  plates: plates.map(({ faces, ...plate }) => ({ ...plate, side: sides(plate.top, faces, PLATE).join('') })),
});
/** Everything needed to draw one island, worked out when it is first drawn. */
export const landOf = (index: number) => (ready[index] ??= prepare(SAVED[index]));
