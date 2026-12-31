import { checkpoints } from '../data';
import { ISLANDS } from './geography';

/** Where the islands lie on the chart, once for wide screens and once for phones. x and y are the middle of an island, s its scale. */
interface Layout { w: number; h: number; islands: { x: number; y: number; s: number; label: [x: number, y: number] }[] }
const N = Math.min(checkpoints.length, ISLANDS.length), rows = (n: number, place: (i: number) => Layout['islands'][number]) => Array.from({ length: n }, (_, i) => place(i));
export const PEAK = ISLANDS.findIndex((g) => g.peak);
const STEP = 730; // Sagarmatha needs head room
export const LAYOUTS: Record<'wide' | 'tall', Layout> = {
  wide: { w: 1600, h: 420 + (N - 1) * STEP + (N > PEAK ? 90 : 0) + 440, islands: rows(N, (i) => { const right = i % 2 === 0, y = 330 + i * STEP + (i >= PEAK ? 90 : 0); return { x: right ? 1030 : 572, y, s: 1.2, label: [right ? 84 : 1160, y - 10] }; }) },
  tall: { w: 860, h: N * 860 + (N > PEAK ? 60 : 0), islands: rows(N, (i) => { const y = 215 + i * 860 + (i >= PEAK ? 60 : 0); return { x: 440, y, s: 0.97, label: [44, y + 330] }; }) },
};
