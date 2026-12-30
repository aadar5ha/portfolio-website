import { checkpoints } from '../data';
import terrain from './generated/terrain.json';
import { LAYOUTS, type Layout, type LayoutName } from './geography';

/** How many islands there are: one for each visible checkpoint, from the first island on. The chart ends after the last one. */
const N = checkpoints.length;
const crop = (l: Layout): Layout => {
  if (N === l.islands.length) return l;
  const h = Math.round(l.islands[N - 1].y + l.h - l.islands[l.islands.length - 1].y), inside = <T extends { y: number }>(list: T[]) => list.filter((p) => p.y < h - 60);
  return { ...l, h, islands: l.islands.slice(0, N), rocks: inside(l.rocks), clouds: inside(l.clouds), planes: inside(l.planes), balloons: inside(l.balloons) };
};
export const SHOWN: Record<LayoutName, Layout> = { wide: crop(LAYOUTS.wide), tall: crop(LAYOUTS.tall) };
/** Bridges and path legs between the islands that are shown. */
export const chartOf = (name: LayoutName) => { const c = terrain.chart[name], legs = N - 1; return { spans: c.spans.slice(0, legs), posts: c.posts.slice(0, legs * 2), legs: c.legs.slice(0, legs), arrows: c.arrows.slice(0, legs) }; };
