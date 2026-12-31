import { checkpoints } from '../data';
import { ISLANDS } from './geography';

/** x and y are the middle of an island, s its scale, all in chart units. */
export interface Place {
  x: number;
  y: number;
  s: number;
  label: [x: number, y: number];
}
export interface Layout {
  w: number;
  h: number;
  islands: Place[];
}
export type LayoutName = 'wide' | 'tall';

const COUNT = Math.min(checkpoints.length, ISLANDS.length);
/** Sagarmatha needs head room, so it and everything after it moves down. */
export const PEAK = ISLANDS.findIndex((island) => island.peak);
const HEAD_ROOM = 90;
const roomAbove = (i: number) => (i >= PEAK ? HEAD_ROOM : 0);

/** From one island to the next. */
const WIDE_STEP = 730;
const TALL_STEP = 950;

const places = (place: (i: number) => Place) => Array.from({ length: COUNT }, (_, i) => place(i));

/**
 * Where the islands lie on the chart, once for wide screens and once for phones.
 * On phones a name stands right above its island (label is its lower edge), so it never reads as the title of the next one.
 */
export const LAYOUTS: Record<LayoutName, Layout> = {
  wide: {
    w: 1600,
    h: 420 + (COUNT - 1) * WIDE_STEP + roomAbove(COUNT - 1) + 440,
    islands: places((i) => {
      const onTheRight = i % 2 === 0;
      const y = 330 + i * WIDE_STEP + roomAbove(i);
      return { x: onTheRight ? 1030 : 572, y, s: 1.2, label: [onTheRight ? 84 : 1160, y + 14] };
    }),
  },
  tall: {
    w: 860,
    h: COUNT * TALL_STEP + roomAbove(COUNT - 1) + 30,
    islands: places((i) => {
      const y = 644 + i * TALL_STEP + roomAbove(i);
      return { x: 430, y, s: 0.92, label: [44, y - 224 - (i === PEAK ? HEAD_ROOM : 0)] };
    }),
  },
};
