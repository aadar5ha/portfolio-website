/**
 * THE GEOGRAPHY. Each island is described on its own flat plan, with 0 0 in the middle, and is drawn as a layered model:
 * terrain slabs on top, a circuit layer and a ground layer hanging below.
 * After a change run `npm run terrain` to cut the layers again.
 */
export type Pt = readonly [number, number];

/** 1 looks straight down, smaller tips the ground away from the viewer. */
export const TILT = 0.58;

/** x, y, width, depth, height, and for stacked parts the height it starts at. `roof` is how wide a sloping roof still is at its top, 0 to 1. */
type Block = readonly [x: number, y: number, w: number, d: number, h: number, from?: number, roof?: number];
/** A temple with three tiled roofs on a stepped base, as in the squares of Bhaktapur. */
const pagoda = (x: number, y: number): Block[] => [
  [x, y, 104, 104, 7],
  [x, y, 82, 82, 7, 7],
  [x, y, 46, 46, 24, 14],
  [x, y, 92, 92, 15, 36, 0.4],
  [x, y, 32, 32, 14, 51],
  [x, y, 68, 68, 13, 63, 0.36],
  [x, y, 21, 21, 12, 76],
  [x, y, 46, 46, 13, 86, 0.14],
  [x, y, 5, 5, 13, 99],
];
/** Something modern that stands on the ground, or `up` above it on a roof. Drawn in scripts/terrain/objects.ts, coloured in islands.css. */
type Simple = 'turbine' | 'mast' | 'dish' | 'dome' | 'solar' | 'pad';
/** Whole scenes, drawn in scripts/terrain/scenery.ts. Each gets a terrace cut for it: the slab that is there by nature, or number `up`. A hall and an archive are cut into the cliff, and `size` is their number of racks. */
type Scene =
  | 'ops'
  | 'hall'
  | 'archive'
  | 'lab'
  | 'hub'
  | 'factory'
  | 'test'
  | 'crates'
  | 'post'
  | 'books'
  | 'notebook'
  | 'store'
  | 'firewall'
  | 'vault'
  | 'node'
  | 'beacon'
  | 'crane'
  | 'cubes'
  | 'bridge';
export type Thing = readonly [
  kind: Simple | Scene,
  x: number,
  y: number,
  size: number,
  up?: number,
  turn?: number,
];

export interface Island {
  /** Ground colours, styled as .biome-* in islands.css */
  biome: 'sage' | 'lichen' | 'khet' | 'pine' | 'clay' | 'glacier' | 'bloom' | 'dune';
  radius: Pt;
  /** Change the seed for a different coastline; rough 0 is a smooth oval. */
  seed: number;
  rough: number;
  /** How many slabs the land is cut into, and how thick each one is. */
  levels: number;
  rise: number;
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
  blocks: Block[];
  turn: number;
  /** Blocks with solar panels on the roof, counted from 0. Windows come by themselves. */
  solar?: number[];
  things?: Thing[];
  /** Circuit lines set into the ground: start x, y, direction in eighths of a turn, number of lines. */
  circuits: [number, number, number, number][];
  /** Paths with glowing fibre in them, through these points. */
  fibres?: Pt[][];
  /** Water from a lake over the edge, through these points. */
  stream?: Pt[];
  /** A gorge that cuts the island in two: its line, how wide and how deep. */
  rift?: { line: Pt[]; width: number; depth: number };
  /** Names with a thin line to what they mean: the spot, how high above the ground, and how far the line leads to the side and up. Pointing at one shows its role. */
  tags?: { text: string; role: string; x: number; y: number; up: number; to: Pt }[];
  place: { text: string; note: string; x: number; y: number };
  /** Nepal's flag on the summit. */
  flag?: true;
  /** Words set into the ground: an easter egg. */
  carving?: { text: string; x: number; y: number };
}

/** In checkpoint order. The place names are fictional, apart from Sagarmatha, and use ordinary Nepali words. */
export const ISLANDS: Island[] = [
  {
    biome: 'sage',
    radius: [430, 330],
    seed: 3,
    rough: 0.62,
    levels: 7,
    rise: 11,
    turn: 24, // home: soft hills around a lake
    hills: [
      [-190, -110, 150, 0.72],
      [-60, -170, 120, 0.42],
      [230, -60, 110, 0.4],
    ],
    lakes: [[60, 40, 88, 50]],
    woods: [
      [-300, 40, 60, 26],
      [-120, 150, 70, 22],
      [270, 90, 60, 18],
    ],
    blocks: [
      [-60, 60, 34, 34, 30],
      [-20, 86, 26, 26, 20],
      [-96, 96, 28, 22, 16],
    ],
    solar: [0, 1],
    things: [
      ['turbine', -236, -112, 46],
      ['turbine', -186, -136, 52],
      ['turbine', -134, -112, 44],
      ['ops', 34, 156, 1],
      ['hall', 190, 266, 9, 1, -16],
      ['mast', 262, -84, 46],
      ['dish', 216, -56, 18],
    ],
    circuits: [],
    fibres: [
      [
        [-256, -96],
        [-268, -36],
        [-200, 18],
        [-214, 92],
        [-150, 146],
        [-80, 150],
        [-24, 160],
      ],
      [
        [-8, 66],
        [-14, 6],
        [40, -34],
        [122, -44],
        [206, -58],
      ],
      [
        [262, -78],
        [288, -12],
        [226, 40],
        [206, 108],
        [182, 160],
        [178, 214],
      ],
      [
        [-150, 146],
        [-138, 206],
        [-58, 246],
        [40, 252],
        [120, 238],
        [178, 214],
      ],
    ],
    tags: [
      { text: 'Relay 01', role: 'Communication', x: 262, y: -84, up: 47, to: [30, -22] },
      { text: 'Data center', role: 'Infrastructure', x: 160, y: 272, up: -14, to: [20, 46] },
    ],
    place: { text: 'Bisauni', note: '1 320 m', x: -74, y: -168 },
  },
  {
    biome: 'khet',
    radius: [430, 325],
    seed: 12,
    rough: 0.6,
    levels: 15,
    rise: 7,
    turn: 27, // rice terraces above a temple square
    hills: [
      [-190, -130, 200, 0.92],
      [120, -190, 190, 0.7],
      [330, -60, 90, 0.3],
    ],
    lakes: [[196, 132, 46, 20]],
    woods: [
      [-330, 40, 50, 16],
      [320, 70, 60, 20],
    ],
    blocks: [
      ...pagoda(70, 70),
      [-34, 40, 40, 30, 24],
      [-10, 98, 34, 28, 18],
      [150, 20, 38, 30, 26],
      [168, 74, 30, 28, 18],
    ],
    solar: [9, 11],
    things: [
      ['store', -176, 84, 1, undefined, 14],
      ['firewall', 20, 184, 210, undefined, 8],
      ['mast', 128, -190, 48],
    ],
    circuits: [],
    fibres: [
      [
        [-20, 316],
        [14, 256],
        [20, 200],
        [34, 150],
      ],
      [
        [34, 150],
        [-50, 150],
        [-120, 118],
      ],
      [
        [176, 14],
        [216, -40],
        [196, -110],
        [150, -150],
        [128, -186],
      ],
    ],
    tags: [
      { text: 'Firewall', role: 'Protection', x: 86, y: 194, up: 12, to: [40, 40] },
      { text: 'Wi-Fi lab', role: 'Wireless', x: 128, y: -190, up: 20, to: [-22, 0] },
    ],
    place: { text: 'Lamo Khet', note: '1 390 m', x: -186, y: -132 },
  },
  {
    biome: 'pine',
    radius: [430, 335],
    seed: 33,
    rough: 0.62,
    levels: 8,
    rise: 11,
    turn: -26, // a lab and a small network among the trees
    hills: [
      [-210, -90, 150, 0.7],
      [220, -110, 140, 0.8],
      [30, -210, 120, 0.4],
    ],
    lakes: [[210, 110, 60, 30]],
    woods: [
      [-260, 40, 90, 54],
      [-60, -130, 90, 40],
      [130, 180, 70, 30],
      [320, 10, 60, 26],
      [-110, 190, 70, 26],
    ],
    blocks: [
      [-262, 118, 44, 30, 26],
      [-218, 146, 28, 24, 17],
    ],
    solar: [0],
    things: [
      ['lab', -36, 40, 1, undefined, 14],
      ['hub', 188, 0, 1, undefined, 14],
      ['dish', -212, -92, 18],
    ],
    circuits: [],
    fibres: [
      [
        [-104, 10],
        [-170, -20],
        [-212, -86],
      ],
      [
        [30, 40],
        [84, 36],
        [140, 10],
      ],
      [
        [-206, 146],
        [-172, 206],
        [-70, 232],
        [40, 226],
        [130, 176],
        [164, 128],
      ],
    ],
    stream: [
      [206, 116],
      [186, 150],
      [214, 186],
      [196, 226],
    ],
    tags: [
      { text: 'Linux lab', role: 'Systems', x: -70, y: 20, up: 38, to: [-40, -50] },
      { text: 'Network', role: 'Connections', x: 188, y: 0, up: 28, to: [44, -40] },
    ],
    place: { text: 'Hariyo Ban', note: '1 725 m', x: 222, y: -112 },
  },
  {
    biome: 'lichen',
    radius: [440, 335],
    seed: 14,
    rough: 0.58,
    levels: 5,
    rise: 11,
    turn: 30, // a workshop and a test bench on either side of a gorge
    hills: [
      [-20, -20, 270, 0.62],
      [250, -120, 110, 0.5],
      [-280, -100, 90, 0.4],
    ],
    lakes: [],
    woods: [
      [-310, 70, 56, 22],
      [300, 130, 50, 14],
    ],
    blocks: [
      [-46, -150, 40, 40, 66],
      [6, -124, 38, 38, 46],
      [-98, -176, 36, 36, 42],
      [42, -86, 32, 32, 28],
      [-6, -186, 34, 34, 30],
    ],
    solar: [1],
    things: [
      ['pad', -46, -150, 13, 66],
      ['factory', -130, 4, 1, undefined, 26],
      ['test', 236, 6, 1, undefined, 24],
      ['crates', 308, 84, 1, undefined, 24],
      ['bridge', 104, 84, 130, 4, -8],
    ],
    circuits: [],
    rift: {
      line: [
        [132, -380],
        [104, -220],
        [128, -100],
        [92, 20],
        [118, 150],
        [92, 380],
      ],
      width: 46,
      depth: 2.2,
    },
    fibres: [
      [
        [-62, 70],
        [-20, 100],
        [40, 94],
      ],
      [
        [168, 74],
        [200, 66],
        [226, 44],
      ],
      [
        [-262, 184],
        [-214, 184],
        [-172, 184],
        [-124, 154],
        [-66, 152],
        [-14, 182],
        [36, 182],
      ],
      [
        [-172, 184],
        [-124, 216],
        [-66, 216],
        [-14, 182],
      ],
    ],
    tags: [
      { text: 'Build lab', role: 'Development', x: -176, y: -10, up: 28, to: [-34, -46] },
      { text: 'Test bench', role: 'Testing', x: 236, y: 0, up: 26, to: [32, -20] },
    ],
    place: { text: 'Dobato', note: '905 m', x: 262, y: -128 },
  },
  {
    biome: 'clay',
    radius: [430, 320],
    seed: 8,
    rough: 0.66,
    levels: 9,
    rise: 11,
    turn: -22, // a terraced open pit
    hills: [
      [40, -30, 215, 1.05],
      [60, -20, 104, -1.12],
      [-270, -40, 90, 0.36],
    ],
    lakes: [],
    woods: [
      [-310, 70, 46, 12],
      [300, 60, 50, 14],
    ],
    blocks: [
      [-170, 118, 60, 30, 26],
      [-108, 146, 30, 30, 44],
      [-222, 92, 30, 24, 16],
    ],
    solar: [0],
    things: [
      ['turbine', -290, -44, 46],
      ['turbine', -244, -56, 52],
      ['solar', 226, 122, 3],
      ['cubes', 58, -8, 1],
      ['crane', 160, 30, 56],
      ['archive', -6, 280, 8, 1, 7],
    ],
    circuits: [],
    fibres: [
      [
        [-20, 236],
        [-100, 214],
        [-176, 172],
        [-236, 128],
        [-288, 62],
        [-300, 0],
        [-286, -44],
      ],
      [
        [150, 50],
        [128, 104],
        [40, 132],
        [-70, 142],
      ],
    ],
    tags: [
      { text: 'Data mine', role: 'Collection', x: 118, y: 30, up: 50, to: [14, -50] },
      { text: 'Log archive', role: 'Records', x: 24, y: 282, up: -14, to: [30, 46] },
    ],
    place: { text: 'Khani', note: '1 480 m', x: -86, y: -84 },
  },
  {
    biome: 'glacier',
    radius: [450, 330],
    seed: 21,
    rough: 0.6,
    levels: 18,
    rise: 13,
    turn: 0, // the highest place there is
    hills: [
      [-250, -30, 120, 0.2],
      [240, -10, 130, 0.24],
    ],
    peak: [0, -60, 330, 1.02],
    lakes: [],
    woods: [
      [-330, 90, 44, 14],
      [330, 70, 46, 14],
    ],
    blocks: [],
    things: [
      ['dome', -246, 74, 17],
      ['dome', -204, 92, 21],
      ['dome', -254, 112, 14],
      ['mast', 252, 6, 40],
      ['vault', -4, 128, 1, 3, 6],
      ['node', 142, 124, 11, undefined, 28],
      ['node', 202, 148, 9, undefined, 28],
      ['node', 256, 176, 7.5, undefined, 28],
    ],
    circuits: [],
    fibres: [
      [
        [-186, 118],
        [-130, 150],
        [-56, 158],
      ],
      [
        [58, 162],
        [100, 150],
        [142, 124],
        [202, 148],
        [256, 176],
      ],
    ],
    tags: [
      { text: 'Key vault', role: 'Key storage', x: -30, y: 128, up: 38, to: [-76, -30] },
      { text: 'Chain of trust', role: 'Verification', x: 142, y: 124, up: 26, to: [40, -40] },
    ],
    place: { text: 'Sagarmatha', note: '8848.86 m', x: 0, y: -62 },
    flag: true,
    carving: { text: 'Giving up is not in the blood sir', x: 0, y: 236 },
  },
  {
    biome: 'bloom',
    radius: [455, 335],
    seed: 26,
    rough: 0.6,
    levels: 9,
    rise: 11,
    turn: 22, // hills of rhododendron around a quiet bay, with a library built like a pile of books
    hills: [
      [-250, -70, 150, 0.86],
      [-20, -190, 150, 0.6],
      [250, -110, 130, 0.72],
    ],
    lakes: [[-70, -20, 70, 34]],
    bays: [[-150, 330, 130, 1]],
    woods: [
      [-300, 20, 80, 46],
      [-130, -130, 80, 34],
      [60, -170, 80, 34],
      [310, 10, 70, 34],
      [230, 170, 60, 20],
    ],
    blocks: [],
    things: [
      ['books', 70, 36, 88],
      ['books', 172, 96, 58],
      ['notebook', 26, 186, 1, undefined, 14],
      ['dome', -52, 84, 25],
      ['solar', -166, 96, 2],
    ],
    circuits: [],
    fibres: [
      [
        [-26, 92],
        [0, 130],
        [20, 160],
      ],
      [
        [-52, 110],
        [-110, 130],
        [-150, 112],
      ],
      [
        [190, 62],
        [236, 20],
        [222, -50],
        [240, -90],
      ],
      [
        [62, 190],
        [120, 176],
        [160, 140],
      ],
    ],
    tags: [
      { text: 'Library', role: 'Reference', x: 40, y: 20, up: 50, to: [-60, -26] },
      { text: 'Open notebook', role: 'Notes', x: 44, y: 190, up: 6, to: [40, 44] },
    ],
    place: { text: 'Gurans Danda', note: '2 850 m', x: 250, y: -112 },
  },
  {
    biome: 'dune',
    radius: [440, 325],
    seed: 47,
    rough: 0.86,
    levels: 5,
    rise: 11,
    turn: 18, // a harbour with a mail room, a relay mast and a light on the shore
    hills: [
      [-120, -80, 170, 0.75],
      [230, -30, 100, 0.4],
    ],
    lakes: [],
    bays: [[150, 300, 120, 0.9]],
    woods: [
      [-280, 30, 56, 18],
      [250, 70, 50, 14],
    ],
    blocks: [
      [40, 60, 56, 26, 20],
      [84, 92, 56, 26, 20],
      [-6, 30, 40, 26, 28],
    ],
    solar: [1],
    things: [
      ['mast', 66, -56, 84],
      ['dish', 134, -30, 24],
      ['post', -92, 116, 1],
      ['beacon', 42, 232, 1],
    ],
    circuits: [],
    fibres: [
      [
        [-40, 136],
        [20, 150],
        [66, 128],
        [80, 108],
      ],
      [
        [20, 150],
        [6, 188],
        [28, 214],
      ],
      [
        [-136, 74],
        [-190, 20],
        [-160, -40],
        [-136, -68],
      ],
      [
        [92, 74],
        [112, 20],
        [134, -26],
      ],
    ],
    tags: [
      { text: 'Mail room', role: 'Messages', x: -118, y: 100, up: 30, to: [-46, -44] },
      { text: 'Uplink', role: 'Communication', x: 134, y: -30, up: 50, to: [40, -20] },
    ],
    place: { text: 'Kalo Danda', note: '120 m', x: -120, y: -84 },
  },
];
