import { memo } from 'react';
import terrain from './generated/terrain.json';
import { ISLANDS } from './geography';

interface Level { z: number; top: string; sides: string[]; wires?: string; pads?: string; trees?: string; water?: string; lines?: string }
interface Land { box: number[]; levels: Level[]; plates: { top: string; side: string; wires?: string; pads?: string }[]; blocks: { roof: string; left: string; right: string }[]; ties: string; place: number[]; carving?: number[] }
const LANDS = terrain as unknown as Land[];
/** The drawing's frame, in the island's own units. A flag needs more room above; nothing outside the frame is painted. */
export const frameOf = (i: number, words = true) => { const [l, t, r, b] = LANDS[i].box, up = words && ISLANDS[i].flag ? 150 : 70; return { x: l - 24, y: t - up, w: r - l + 48, h: b - t + up + 100 }; };

export const topOf = (i: number) => LANDS[i].box[1];

/** The whole island as one shape. Stroked behind the drawing, it shows as an outline around it. */
const OUTLINES = LANDS.map((l) => [...l.plates.flatMap((p) => [p.top, p.side]), ...l.levels.flatMap((v) => [v.top, ...v.sides]), ...l.blocks.flatMap((b) => [b.roof, b.left, b.right])].join(''));

/** A star with n rays around a point. */
const star = (x: number, y: number, n: number, far: number, near: number) => `M${Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? near : far, a = (i * Math.PI) / n; return `${(x + Math.sin(a) * r).toFixed(3)} ${(y - Math.cos(a) * r).toFixed(3)}`; }).join('L')}Z`;
/** Nepal's flag in the proportions the constitution gives it: 3 wide and 4 high, the notch where the two pennants meet, moon above and sun below. */
const FLAG = { cloth: 'M0 0L3 1.879H.879L3 4H0Z', signs: `M.2 1.08A.55 .55 0 0 0 1.3 1.08A.62 .62 0 0 1 .2 1.08Z${star(0.75, 1.28, 8, 0.25, 0.14)}${star(0.75, 2.95, 12, 0.55, 0.34)}` };

/** One island, back to front: shadow, ground layer, circuit layer, then the terrain slab by slab. */
export const Island = memo(({ index, words = true }: { index: number; words?: boolean }) => {
  const { box, levels, plates, blocks, ties, place, carving } = LANDS[index], g = ISLANDS[index], f = frameOf(index, words), [front, back] = plates;
  return (
    <svg className={`island biome-${g.biome}`} viewBox={`${f.x} ${f.y} ${f.w} ${f.h}`} aria-hidden="true">
      <radialGradient className="floor" id={`floor-${index}`}><stop offset=".3" stopOpacity=".17" /><stop offset=".68" stopOpacity=".07" /><stop offset="1" stopOpacity="0" /></radialGradient>
      <ellipse cx={(box[0] + box[2]) / 2} cy={box[3] - 10} rx={(box[2] - box[0]) * 0.52} ry="96" fill={`url(#floor-${index})`} />
      {words && <path className="outline" d={OUTLINES[index]} />}
      <path className="tie" d={ties} />
      <g className="ground"><path className="side" d={back.side} /><path className="top" d={back.top} /></g>
      <g className="signal"><path className="side" d={front.side} /><path className="top" d={front.top} /><path className="wire" d={front.wires} /><path className="pad" d={front.pads} /></g>
      {levels.map((l, i) => (
        <g key={l.z} className="level" style={{ '--e': `${Math.round((i / (levels.length - 1)) * 100)}%` } as React.CSSProperties}>
          {i > 0 && <path className="cast" d={l.top} transform={`translate(9 ${g.rise + 5})`} />}
          {l.sides.map((d, j) => d && <path key={j} className={`side s${j}`} d={d} />)}
          <path className="top" d={l.top} />
          {l.lines && <path className="lines" d={l.lines} />}
          {l.water && <path className="water" d={l.water} />}
          {l.wires && <><path className="wire" d={l.wires} /><path className="pad" d={l.pads} /></>}
          {l.trees && <><path className="tree shade" d={l.trees} /><path className="tree" d={l.trees} /></>}
        </g>))}
      {blocks.map((b) => <g key={b.roof} className="block"><path className="s0" d={b.left} /><path className="s2" d={b.right} /><path className="roof" d={b.roof} /></g>)}
      {words && <>
        {carving && g.carving && <text className="carving" transform={`matrix(1 0 0 .62 ${carving[0]} ${carving[1]})`} textAnchor="middle">{g.carving.text}</text>}
        <g className="place" transform={`translate(${place[0]} ${place[1]})`}>{g.flag ? <g className="flag"><path d="M0 0v-98" /><g transform="translate(1.5 -96) scale(15)"><path className="cloth" d={FLAG.cloth} /><path className="signs" d={FLAG.signs} /></g></g> : <path d="M0 0v-34" />}<circle r="2.6" /><circle className="ring" r="7" /><text x={g.flag ? -11 : 9} y="-29" textAnchor={g.flag && 'end'}>{g.place.text}</text><text className="note" x={g.flag ? -11 : 9} y="-14" textAnchor={g.flag && 'end'}>{g.place.note}</text></g>
      </>}
    </svg>
  );
});
