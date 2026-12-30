/**
 * THE GEOGRAPHY — every hand-placed feature of the fictional floating islands.
 *
 * ISLANDS describes each island on its own flat plan; the ground is tilted by TILT when drawn.
 * LAYOUTS places the islands down the scrolling chart, once for wide screens and once for phones.
 * After a change run `npm run terrain` to redraw coasts, cliffs, woods, peaks and bridges.
 */
import type { Pt } from './geometry.ts';

/** 1 looks straight down, smaller tips the ground away from the viewer. */
export const TILT = 0.76;

export interface Island {
  /** Ground colours, styled as .biome-* in map.css */
  biome: 'meadow' | 'quarry' | 'valley' | 'alpine' | 'forest' | 'shore';
  centre: Pt; radius: Pt;
  /** Change the seed for a different coastline; rough 0 is a smooth oval. */
  seed: number; rough: number;
  marker: Pt;
  /** Landmark drawing, relative to the marker. */
  landmark: { dx: number; dy: number; s: number };
  /** How high the ground rises, 0–1. */
  /** How far the rock hangs below the island. */
  depth: number;
  relief: number;
  hills: { x: number; y: number; r: number; h: number }[];
  /** [x, baseline y, width, height] */
  peaks: [number, number, number, number][];
  rivers: { pts: Pt[]; w: [number, number] }[];
  ponds: { x: number; y: number; rx: number; ry: number }[];
  roads: Pt[][]; trails: Pt[][];
  woods: { x: number; y: number; rx: number; ry: number }[];
  /** Share of conifers in the woods, 0–1. */
  conifer: number;
  settlements: { x: number; y: number; n: number }[];
  fields: { x: number; y: number; cols: number; rows: number; a: number }[];
  viewpoints: { x: number; y: number; elev: string }[];
  spots: { x: number; y: number; v: string }[];
  /** The yellow band of rock across the last peak, which makes it Sagarmatha. */
  sagarmatha?: string;
  /** Words carved into the rock, as drawn: an easter egg. */
  carving?: { x: number; y: number; lines: string[] };
  labels: { text: string; kind: 'region' | 'water' | 'place'; x: number; y: number }[];
}

/** In checkpoint order. Names are fictional and use ordinary Nepali words for landforms. */
export const ISLANDS: Island[] = [
  { // 1 — The Beginning: home fields and a village tree
    biome: 'meadow', centre: [370, 960], radius: [275, 185], seed: 3, rough: 0.1, marker: [345, 985], landmark: { dx: 0, dy: -34, s: 1.5 }, depth: 150, relief: 0.3,
    hills: [{ x: 210, y: 900, r: 80, h: 0.2 }, { x: 480, y: 1070, r: 90, h: 0.14 }, { x: 470, y: 850, r: 70, h: 0.14 }],
    peaks: [], rivers: [{ w: [3, 11], pts: [[470, 830], [505, 900], [485, 985], [530, 1050], [520, 1190]] }],
    ponds: [{ x: 185, y: 975, rx: 26, ry: 12 }],
    roads: [[[345, 985], [420, 1000], [490, 992], [560, 955], [610, 962]]], trails: [[[345, 985], [250, 1010], [150, 990]]],
    woods: [{ x: 205, y: 890, rx: 65, ry: 38 }, { x: 420, y: 838, rx: 55, ry: 30 }, { x: 210, y: 1065, rx: 60, ry: 32 }, { x: 585, y: 1030, rx: 38, ry: 38 }], conifer: 0.15,
    settlements: [{ x: 562, y: 925, n: 4 }], fields: [{ x: 420, y: 1072, cols: 5, rows: 3, a: -5 }, { x: 555, y: 865, cols: 2, rows: 2, a: 12 }],
    viewpoints: [], spots: [], labels: [{ text: 'Bisauni', kind: 'place', x: 562, y: 902 }],
  },
  { // 2 — The Workshop: bare rock, quarries and a mill stream
    biome: 'quarry', centre: [400, 500], radius: [270, 165], seed: 8, rough: 0.12, marker: [400, 530], landmark: { dx: 0, dy: -36, s: 1.45 }, depth: 175, relief: 0.5,
    hills: [{ x: 280, y: 470, r: 90, h: 0.25 }, { x: 520, y: 470, r: 80, h: 0.24 }, { x: 330, y: 600, r: 70, h: 0.14 }],
    peaks: [[292, 428, 130, 84], [360, 402, 170, 106], [560, 440, 130, 78], [470, 408, 150, 86]],
    rivers: [{ w: [3, 11], pts: [[545, 445], [515, 505], [545, 565], [505, 620], [525, 720]] }], ponds: [],
    roads: [[[400, 530], [300, 545], [210, 520], [150, 530]]], trails: [[[300, 545], [270, 600], [300, 640]]],
    woods: [{ x: 215, y: 590, rx: 55, ry: 34 }, { x: 615, y: 570, rx: 42, ry: 34 }, { x: 365, y: 640, rx: 50, ry: 18 }], conifer: 0.7,
    settlements: [{ x: 612, y: 498, n: 3 }], fields: [], viewpoints: [{ x: 425, y: 646, elev: '1480' }], spots: [], labels: [],
  },
  { // 3 — The Valley of Creations: the largest settlement, with terraces along a river
    biome: 'valley', centre: [985, 795], radius: [298, 230], seed: 14, rough: 0.09, marker: [985, 830], landmark: { dx: 0, dy: -36, s: 1.7 }, depth: 185, relief: 0.38,
    hills: [{ x: 1110, y: 720, r: 90, h: 0.24 }, { x: 900, y: 690, r: 80, h: 0.16 }, { x: 1150, y: 900, r: 80, h: 0.14 }, { x: 930, y: 960, r: 70, h: 0.12 }],
    peaks: [], rivers: [{ w: [4, 19], pts: [[915, 610], [860, 680], [885, 745], [815, 815], [840, 910], [790, 970], [775, 1080]] }],
    ponds: [{ x: 1195, y: 815, rx: 30, ry: 14 }],
    roads: [[[985, 830], [1090, 870], [1180, 925], [1280, 905]], [[985, 830], [905, 885], [838, 880], [740, 895], [670, 880]]], trails: [[[1090, 870], [1070, 950], [1090, 1030]]],
    woods: [{ x: 985, y: 632, rx: 62, ry: 34 }, { x: 1195, y: 745, rx: 50, ry: 42 }, { x: 755, y: 820, rx: 38, ry: 45 }, { x: 870, y: 980, rx: 44, ry: 28 }], conifer: 0.3,
    settlements: [{ x: 752, y: 925, n: 5 }], fields: [{ x: 1165, y: 975, cols: 4, rows: 3, a: -14 }, { x: 985, y: 968, cols: 5, rows: 2, a: 3 }, { x: 830, y: 655, cols: 1, rows: 2, a: -20 }],
    viewpoints: [], spots: [{ x: 1075, y: 745, v: '905' }], labels: [{ text: 'Dobato', kind: 'place', x: 752, y: 900 }],
  },
  { // 4 — The Summit: snow peaks around the highest point
    biome: 'alpine', centre: [1035, 295], radius: [325, 180], seed: 21, rough: 0.1, marker: [1040, 385], landmark: { dx: 0, dy: -266, s: 1.15 },
    carving: { x: 990, y: 266, lines: ['Giving up is', 'not in the', 'blood sir'] },
    sagarmatha: 'M840 236L930 214 985 222 1040 206 1100 216 1160 200 1250 222V240L1160 218 1100 234 1040 224 985 240 930 232 840 254Z', depth: 190, relief: 0.75,
    hills: [{ x: 880, y: 300, r: 110, h: 0.2 }, { x: 1190, y: 300, r: 110, h: 0.2 }],
    peaks: [[940, 285, 180, 135], [1010, 255, 160, 100], [1115, 250, 190, 122], [1205, 290, 220, 158], [1295, 322, 140, 88], [1175, 385, 170, 104], [1040, 440, 350, 310]],
    rivers: [{ w: [2, 9], pts: [[905, 385], [890, 430], [915, 520]] }], ponds: [], roads: [], trails: [[[1040, 385], [1150, 425], [1222, 428]]],
    woods: [{ x: 815, y: 412, rx: 55, ry: 22 }, { x: 965, y: 446, rx: 36, ry: 18 }, { x: 1270, y: 385, rx: 48, ry: 30 }], conifer: 1,
    settlements: [], fields: [], viewpoints: [{ x: 800, y: 92, elev: '8848.86' }], spots: [], labels: [{ text: 'Sagarmatha Chuchuro', kind: 'region', x: 850, y: 58 }],
  },
  { // 5 — The Archive: a library deep in the pine forest
    biome: 'forest', centre: [1620, 435], radius: [262, 210], seed: 33, rough: 0.1, marker: [1610, 490], landmark: { dx: 4, dy: -36, s: 1.5 }, depth: 165, relief: 0.45,
    hills: [{ x: 1500, y: 340, r: 90, h: 0.2 }, { x: 1740, y: 370, r: 100, h: 0.26 }, { x: 1520, y: 540, r: 80, h: 0.14 }],
    peaks: [], rivers: [{ w: [3, 11], pts: [[1690, 290], [1720, 370], [1700, 440], [1790, 500], [1900, 520]] }],
    ponds: [{ x: 1470, y: 470, rx: 30, ry: 14 }], roads: [[[1610, 490], [1530, 505], [1440, 510], [1370, 500]]], trails: [[[1610, 490], [1690, 480], [1775, 420], [1732, 335]]],
    woods: [{ x: 1480, y: 365, rx: 75, ry: 60 }, { x: 1780, y: 370, rx: 70, ry: 65 }, { x: 1610, y: 290, rx: 85, ry: 34 }, { x: 1500, y: 575, rx: 60, ry: 34 }, { x: 1800, y: 560, rx: 45, ry: 32 }, { x: 1610, y: 620, rx: 45, ry: 20 }], conifer: 0.92,
    settlements: [{ x: 1435, y: 545, n: 2 }], fields: [], viewpoints: [{ x: 1728, y: 322, elev: '1725' }], spots: [], labels: [{ text: 'Hariyo Ban', kind: 'region', x: 1490, y: 318 }],
  },
  { // 6 — The Final Destination: a harbour village on warm sand
    biome: 'shore', centre: [1595, 965], radius: [272, 180], seed: 41, rough: 0.11, marker: [1580, 970], landmark: { dx: 0, dy: -34, s: 1.45 }, depth: 140, relief: 0.22,
    hills: [{ x: 1730, y: 900, r: 80, h: 0.2 }, { x: 1450, y: 1040, r: 70, h: 0.14 }],
    peaks: [], rivers: [], ponds: [{ x: 1425, y: 1030, rx: 44, ry: 24 }, { x: 1780, y: 1000, rx: 22, ry: 10 }],
    roads: [[[1580, 970], [1690, 1010], [1720, 1065], [1700, 1160]]], trails: [],
    woods: [{ x: 1480, y: 1100, rx: 40, ry: 22 }, { x: 1785, y: 930, rx: 45, ry: 42 }, { x: 1480, y: 860, rx: 50, ry: 28 }], conifer: 0.1,
    settlements: [{ x: 1782, y: 1072, n: 4 }], fields: [{ x: 1590, y: 1096, cols: 4, rows: 2, a: 4 }], viewpoints: [], spots: [{ x: 1462, y: 898, v: '120' }],
    labels: [{ text: 'Naulo Bandar', kind: 'place', x: 1803, y: 1048 }],
  },
];

/* ------------------------------------------------ the scrolling chart */
export interface Place { x: number; y: number; s: number }
export interface Layout {
  w: number; h: number;
  /** Centre and scale of each island, in checkpoint order: left, right, left… */
  islands: Place[];
  /** The sun or moon above the compass: the day and night switch. */
  lamp: Place;
  compass: Place; name: Place & { text: string; note?: string };
  rocks: (Place & { seed: number })[]; clouds: (Place & { front?: boolean })[]; planes: Place[]; balloons: Place[];
}
export type LayoutName = 'wide' | 'tall';
const PLACED: Record<LayoutName, Layout> = {
  wide: { // one island in full with about half of the next beside it
    w: 1900, h: 3070,
    islands: [{ x: 400, y: 290, s: 1.32 }, { x: 1490, y: 745, s: 1.32 }, { x: 410, y: 1210, s: 1.24 }, { x: 1475, y: 1700, s: 1.22 }, { x: 400, y: 2150, s: 1.34 }, { x: 1490, y: 2600, s: 1.32 }],
    lamp: { x: 1560, y: 118, s: 1 }, compass: { x: 1650, y: 330, s: 1.25 }, name: { x: 1240, y: 170, s: 1, text: 'Nilo Akash', note: '28.4° N  84.1° E' },
    rocks: [{ x: 960, y: 800, s: 1, seed: 5 }, { x: 960, y: 1180, s: 1.1, seed: 9 }, { x: 960, y: 1790, s: 1.1, seed: 12 }, { x: 960, y: 2130, s: 1, seed: 17 }, { x: 900, y: 2760, s: 1.2, seed: 23 }],
    clouds: [{ x: 1400, y: 400, s: 1.3 }, { x: 330, y: 830, s: 1.5 }, { x: 1560, y: 1230, s: 1.5 }, { x: 300, y: 1750, s: 1.3 }, { x: 1500, y: 2210, s: 1.4 }, { x: 330, y: 2790, s: 1.6 }, { x: 760, y: 90, s: 1, front: true }, { x: 80, y: 690, s: 1, front: true }, { x: 1800, y: 1120, s: 1.1, front: true }, { x: 90, y: 1640, s: 1.1, front: true }, { x: 1800, y: 2130, s: 1, front: true }, { x: 560, y: 2960, s: 1.2, front: true }],
    planes: [{ x: 620, y: 780, s: 1.2 }, { x: 1230, y: 2240, s: 1.1 }], balloons: [{ x: 1190, y: 390, s: 1.15 }, { x: 1200, y: 1290, s: 1.2 }, { x: 700, y: 1760, s: 1 }],
  },
  tall: { // pushed to the edges, so the bridges still run across
    w: 860, h: 2620,
    islands: [{ x: 220, y: 240, s: 0.84 }, { x: 640, y: 620, s: 0.84 }, { x: 228, y: 1010, s: 0.78 }, { x: 618, y: 1420, s: 0.76 }, { x: 222, y: 1830, s: 0.86 }, { x: 638, y: 2230, s: 0.84 }],
    lamp: { x: 668, y: 104, s: 0.96 }, compass: { x: 730, y: 262, s: 0.9 }, name: { x: 0, y: 0, s: 0, text: '' },
    rocks: [{ x: 110, y: 630, s: 0.65, seed: 5 }, { x: 760, y: 985, s: 0.65, seed: 12 }, { x: 100, y: 1400, s: 0.65, seed: 17 }, { x: 750, y: 1800, s: 0.65, seed: 23 }, { x: 110, y: 2240, s: 0.65, seed: 28 }],
    clouds: [{ x: 560, y: 130, s: 0.8 }, { x: 260, y: 730, s: 0.9 }, { x: 610, y: 1120, s: 0.9 }, { x: 260, y: 1500, s: 0.9 }, { x: 640, y: 1920, s: 0.9 }, { x: 50, y: 520, s: 0.8, front: true }, { x: 820, y: 900, s: 0.8, front: true }, { x: 40, y: 1310, s: 0.8, front: true }, { x: 820, y: 1700, s: 0.8, front: true }, { x: 230, y: 2380, s: 0.9, front: true }],
    planes: [{ x: 290, y: 640, s: 0.8 }, { x: 290, y: 2260, s: 0.85 }], balloons: [{ x: 590, y: 1000, s: 0.75 }, { x: 270, y: 1400, s: 0.75 }],
  },
};

/** Room above the first island for the welcome text. On wide screens the sun and compass stay up beside it. */
const lower = (l: Layout, d: number, skyToo: boolean): Layout => {
  const down = <T extends Place>(p: T): T => ({ ...p, y: p.y + d });
  return { ...l, h: l.h + d, islands: l.islands.map(down), name: down(l.name), rocks: l.rocks.map(down), clouds: l.clouds.map(down), planes: l.planes.map(down), balloons: l.balloons.map(down), ...(skyToo && { lamp: down(l.lamp), compass: down(l.compass) }) };
};
export const LAYOUTS: Record<LayoutName, Layout> = { wide: lower(PLACED.wide, 150, false), tall: lower(PLACED.tall, 290, true) };

/** A point on an island's plan, tilted, as a place on the chart. */
export const onChart = (l: Layout, i: number, [x, y]: Pt): [number, number] => {
  const p = l.islands[i], [cx, cy] = ISLANDS[i].centre;
  return [p.x + (x - cx) * p.s, p.y + (y - cy) * TILT * p.s];
};
export const markerAt = (l: Layout, i: number) => onChart(l, i, ISLANDS[i].marker);
/** The pathway from checkpoint i to the next: out at the side, along a sideways bridge, in at the facing side. */
export const pathway = (l: Layout, i: number): Pt[] => {
  const a = markerAt(l, i), b = markerAt(l, i + 1), s = l.islands[i].s, t = l.islands[i + 1].s, d = Math.sign(l.islands[i + 1].x - l.islands[i].x);
  // Phones have no room beside an island, so there the bridge lands on its upper shoulder instead.
  const phone = l.w < 1000, out: Pt = [a[0] + d * 215 * s, a[1] + 34 * s], into: Pt = phone ? [b[0] - d * 125 * t, b[1] - 84 * t] : [b[0] - d * 225 * t, b[1] - 34 * t];
  const dx = into[0] - out[0], dy = into[1] - out[1];
  return [a, [a[0] + d * 126 * s, a[1] + 14 * s], out, [out[0] + dx * 0.36, out[1] + dy * 0.27], [out[0] + dx * 0.66, out[1] + dy * 0.73], into, [b[0] - d * (phone ? 72 : 122) * t, b[1] - (phone ? 30 : 12) * t], b];
};
