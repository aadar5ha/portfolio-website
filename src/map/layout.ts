import { checkpoints } from '../data';
import { ISLANDS } from './geography';

/** Where the islands lie on the chart, once for wide screens and once for phones. x and y are the middle of an island, s its scale.
 * On phones a name stands right above its island (label is its lower edge), so that it never reads as the title of the next one. */
interface Layout {
  w: number;
  h: number;
  islands: { x: number; y: number; s: number; label: [x: number, y: number] }[];
}
const N = Math.min(checkpoints.length, ISLANDS.length);
const rows = (n: number, place: (i: number) => Layout['islands'][number]) =>
  Array.from({ length: n }, (_, i) => place(i));
export const PEAK = ISLANDS.findIndex((g) => g.peak);
const STEP = 730; // Sagarmatha needs head room
export const LAYOUTS: Record<'wide' | 'tall', Layout> = {
  wide: {
    w: 1600,
    h: 420 + (N - 1) * STEP + (N > PEAK ? 90 : 0) + 440,
    islands: rows(N, (i) => {
      const right = i % 2 === 0;
      const y = 330 + i * STEP + (i >= PEAK ? 90 : 0);
      return { x: right ? 1030 : 572, y, s: 1.2, label: [right ? 84 : 1160, y + 14] };
    }),
  },
  tall: {
    w: 860,
    h: N * 950 + (N > PEAK ? 90 : 0) + 30,
    islands: rows(N, (i) => {
      const y = 644 + i * 950 + (i >= PEAK ? 90 : 0);
      return { x: 430, y, s: 0.92, label: [44, y - 224 - (i === PEAK ? 90 : 0)] };
    }),
  },
};
