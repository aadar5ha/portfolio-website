/**
 * THE GEOGRAPHY. Each island is described on its own flat plan, with 0 0 in the middle, and is drawn as a layered model:
 * terrain slabs on top, a circuit layer and a ground layer hanging below.
 * After a change run `npm run terrain` to cut the layers again.
 */
export type Pt = readonly [number, number];

/** 1 looks straight down, smaller tips the ground away from the viewer. */
export const TILT = 0.58;

/** x, y, width, depth, height, and for stacked parts the height it starts at. `roof` is how wide a sloping roof still is at its top, 0 to 1. */
export type Block = readonly [x: number, y: number, w: number, d: number, h: number, from?: number, roof?: number];
/** A temple with three tiled roofs on a stepped base, as in the squares of Bhaktapur. */
const pagoda = (x: number, y: number): Block[] => [[x, y, 104, 104, 7], [x, y, 82, 82, 7, 7], [x, y, 46, 46, 24, 14], [x, y, 92, 92, 15, 36, 0.4], [x, y, 32, 32, 14, 51], [x, y, 68, 68, 13, 63, 0.36], [x, y, 21, 21, 12, 76], [x, y, 46, 46, 13, 86, 0.14], [x, y, 5, 5, 13, 99]];
/** A pile of `n` thick books, no two quite the same size. */
const pages = (x: number, y: number, w: number, n: number): Block[] => Array.from({ length: n }, (_, i) => [x + [0, 5, -4, 3, -2][i], y + [0, -3, 2, -2, 3][i], w - [0, 12, 4, 18, 10][i], (w - [0, 12, 4, 18, 10][i]) * 0.74, 10, i * 10]);

/** Something modern that stands on the ground, or `up` above it on a roof. Drawn in scripts/build-terrain.ts, coloured in map.css. */
export type Thing = readonly [kind: 'turbine' | 'mast' | 'dish' | 'dome' | 'solar' | 'pad', x: number, y: number, size: number, up?: number];

export interface Island {
  /** Ground colours, styled as .biome-* in map.css */
  biome: 'sage' | 'lichen' | 'khet' | 'pine' | 'clay' | 'glacier' | 'bloom' | 'dune';
  radius: Pt;
  /** Change the seed for a different coastline; rough 0 is a smooth oval. */
  seed: number; rough: number;
  /** How many slabs the land is cut into, and how thick each one is. */
  levels: number; rise: number;
  /** x, y, radius, height 0–1. A negative height digs a pit. */
  hills: [number, number, number, number][];
  /** A summit with ridges: x, y, radius, height. */
  peak?: [number, number, number, number];
  lakes: [number, number, number, number][];
  /** Bites out of the coast: x, y, radius, strength. */
  bays?: [number, number, number, number][];
  /** x, y, radius, number of trees */
  woods: [number, number, number, number][];
  /** Buildings, as plain blocks. `turn` is their angle. */
  blocks: Block[]; turn: number;
  /** Blocks with solar panels on the roof, counted from 0. Windows come by themselves. */
  solar?: number[];
  things?: Thing[];
  /** Circuit lines set into the ground: start x, y, direction in eighths of a turn, number of lines. */
  circuits: [number, number, number, number][];
  place: { text: string; note: string; x: number; y: number };
  /** Nepal's flag on the summit. */
  flag?: true;
  /** Words set into the ground: an easter egg. */
  carving?: { text: string; x: number; y: number };
}

/** In checkpoint order. The place names are fictional, apart from Sagarmatha, and use ordinary Nepali words. */
export const ISLANDS: Island[] = [
  { biome: 'sage', radius: [430, 330], seed: 3, rough: 0.62, levels: 7, rise: 11, turn: 24, // home: soft hills around a lake
    hills: [[-190, -110, 150, 0.72], [-60, -170, 120, 0.42], [230, -60, 110, 0.4]], lakes: [[60, 40, 88, 50]], woods: [[-300, 40, 60, 26], [-120, 150, 70, 22], [270, 90, 60, 18]],
    blocks: [[-60, 60, 34, 34, 30], [-20, 86, 26, 26, 20], [-96, 96, 28, 22, 16]], solar: [0, 1], things: [['turbine', -236, -112, 46], ['turbine', -186, -136, 52], ['turbine', -134, -112, 44]], circuits: [[-20, 60, 7, 4], [-60, 80, 3, 3], [120, 60, 1, 3]], place: { text: 'Bisauni', note: '1 320 m', x: 250, y: -70 } },
  { biome: 'khet', radius: [430, 325], seed: 12, rough: 0.6, levels: 15, rise: 7, turn: 27, // rice terraces above a temple square
    hills: [[-190, -130, 200, 0.92], [120, -190, 190, 0.7], [330, -60, 90, 0.3]], lakes: [[196, 132, 46, 20]], woods: [[-330, 40, 50, 16], [320, 70, 60, 20]],
    blocks: [...pagoda(70, 70), [-34, 40, 40, 30, 24], [-10, 98, 34, 28, 18], [150, 20, 38, 30, 26], [168, 74, 30, 28, 18]], solar: [9, 11], things: [['solar', -168, 98, 3], ['mast', 128, -190, 48]], circuits: [[40, 130, 3, 4], [-60, 70, 4, 3]], place: { text: 'Lamo Khet', note: '1 390 m', x: -186, y: -132 } },
  { biome: 'pine', radius: [430, 335], seed: 33, rough: 0.62, levels: 8, rise: 11, turn: -26, // an archive among the trees
    hills: [[-210, -90, 150, 0.7], [220, -110, 140, 0.8], [30, -210, 120, 0.4]], lakes: [[210, 110, 60, 30]], woods: [[-260, 40, 90, 54], [-60, -130, 90, 40], [130, 180, 70, 30], [320, 10, 60, 26], [-110, 190, 70, 26]],
    blocks: [[-40, 0, 150, 26, 34], [-22, 38, 150, 26, 34], [-4, 76, 150, 26, 34]], solar: [1], things: [['dish', 118, -30, 17], ['dish', 156, -4, 13]], circuits: [[60, 110, 1, 4], [-90, 80, 3, 4]], place: { text: 'Hariyo Ban', note: '1 725 m', x: 222, y: -112 } },
  { biome: 'lichen', radius: [440, 335], seed: 14, rough: 0.58, levels: 5, rise: 11, turn: 30, // a grid city on a plateau
    hills: [[-20, -20, 270, 0.62], [250, -120, 110, 0.5], [-280, -100, 90, 0.4]], lakes: [], woods: [[-300, 60, 56, 22], [290, 40, 60, 20]],
    blocks: [[-150, -60, 44, 44, 38], [-92, -28, 44, 44, 74], [-34, 4, 44, 44, 52], [24, 36, 44, 44, 30], [-92, -96, 44, 44, 26], [-34, -64, 44, 44, 104], [24, -32, 44, 44, 64], [82, 0, 44, 44, 40], [24, -100, 44, 44, 34], [82, -68, 44, 44, 20], [-150, 8, 44, 44, 18], [-92, 40, 44, 44, 24]],
    solar: [3, 6, 11], things: [['mast', -34, -64, 34, 104], ['pad', -92, -28, 15, 74]], circuits: [[60, 60, 1, 5], [-120, 60, 3, 5], [130, -30, 0, 4], [-180, -20, 4, 4]], place: { text: 'Dobato', note: '905 m', x: 262, y: -128 } },
  { biome: 'clay', radius: [430, 320], seed: 8, rough: 0.66, levels: 9, rise: 11, turn: -22, // a terraced open pit
    hills: [[40, -30, 215, 1.05], [60, -20, 104, -1.12], [-270, -40, 90, 0.36]], lakes: [[62, -8, 40, 24]], woods: [[-310, 70, 46, 12], [300, 60, 50, 14]],
    blocks: [[-170, 118, 60, 30, 26], [-108, 146, 30, 30, 44], [-222, 92, 30, 24, 16]], solar: [0], things: [['turbine', -290, -44, 46], ['turbine', -244, -56, 52], ['solar', 196, 118, 3]], circuits: [[-150, 130, 3, 4], [-150, 130, 7, 3], [140, 150, 1, 3]], place: { text: 'Khani', note: '1 480 m', x: -86, y: -84 } },
  { biome: 'glacier', radius: [450, 330], seed: 21, rough: 0.6, levels: 18, rise: 13, turn: 0, // the highest place there is
    hills: [[-250, -30, 120, 0.2], [240, -10, 130, 0.24]], peak: [0, -60, 330, 1.02], lakes: [], woods: [[-330, 90, 44, 14], [330, 70, 46, 14]], blocks: [],
    things: [['dome', -246, 74, 17], ['dome', -204, 92, 21], ['dome', -254, 112, 14], ['mast', 252, 6, 40]], circuits: [[-120, 150, 3, 4], [150, 140, 1, 4]], place: { text: 'Sagarmatha', note: '8848.86 m', x: 0, y: -62 }, flag: true, carving: { text: 'Giving up is not in the blood sir', x: 0, y: 236 } },
  { biome: 'bloom', radius: [455, 335], seed: 26, rough: 0.6, levels: 9, rise: 11, turn: 22, // hills of rhododendron around a quiet bay, with stacks of written pages
    hills: [[-250, -70, 150, 0.86], [-20, -190, 150, 0.6], [250, -110, 130, 0.72]], lakes: [[-70, -20, 70, 34]], bays: [[-150, 330, 130, 1]], woods: [[-300, 20, 80, 46], [-130, -130, 80, 34], [60, -170, 80, 34], [310, 10, 70, 34], [230, 170, 60, 20]],
    blocks: [...pages(70, 40, 92, 5), ...pages(150, 100, 80, 3), ...pages(46, 122, 70, 2)], things: [['dome', -26, 78, 27], ['solar', -146, 84, 2]], circuits: [[190, 60, 1, 4], [20, 90, 3, 3]], place: { text: 'Gurans Danda', note: '2 850 m', x: 250, y: -112 } },
  { biome: 'dune', radius: [440, 325], seed: 47, rough: 0.86, levels: 5, rise: 11, turn: 18, // a harbour with a relay mast
    hills: [[-120, -80, 170, 0.75], [230, -30, 100, 0.4]], lakes: [], bays: [[150, 300, 120, 0.9]], woods: [[-280, 30, 56, 18], [250, 70, 50, 14]],
    blocks: [[40, 60, 56, 26, 20], [84, 92, 56, 26, 20], [-6, 30, 40, 26, 28]], solar: [1], things: [['mast', 66, -56, 84], ['dish', 112, -34, 17], ['dish', 148, -10, 13]], circuits: [[-120, 40, 3, 4], [110, 60, 1, 5], [-120, 40, 2, 3]], place: { text: 'Naulo Bandar', note: '120 m', x: -120, y: -84 } },
];
