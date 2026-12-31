import { memo } from 'react';
import terrain from './generated/terrain.json';
import { ISLANDS } from './geography';

interface Level { z: number; top: string; sides: string[]; wires?: string; pads?: string; trees?: string; water?: string; lines?: string }
interface Land { box: number[]; levels: Level[]; plates: { top: string; side: string; wires?: string; pads?: string }[]; blocks: { roof: string; left: string; right: string }[]; ties: string; place: number[]; carving?: number[] }
const LANDS = terrain as unknown as Land[];
/** The drawing's frame, in the island's own units. */
export const frameOf = (i: number) => { const [l, t, r, b] = LANDS[i].box; return { x: l - 24, y: t - 70, w: r - l + 48, h: b - t + 170 }; };

/** One island, back to front: shadow, ground layer, circuit layer, then the terrain slab by slab. */
export const Island = memo(({ index, words = true }: { index: number; words?: boolean }) => {
  const { box, levels, plates, blocks, ties, place, carving } = LANDS[index], g = ISLANDS[index], f = frameOf(index), [front, back] = plates;
  return (
    <svg className={`island biome-${g.biome}`} viewBox={`${f.x} ${f.y} ${f.w} ${f.h}`} aria-hidden="true">
      <radialGradient className="floor" id={`floor-${index}`}><stop offset=".3" stopOpacity=".17" /><stop offset=".68" stopOpacity=".07" /><stop offset="1" stopOpacity="0" /></radialGradient>
      <ellipse cx={(box[0] + box[2]) / 2} cy={box[3] - 10} rx={(box[2] - box[0]) * 0.52} ry="96" fill={`url(#floor-${index})`} />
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
        <g className="place" transform={`translate(${place[0]} ${place[1]})`}><path d="M0 0v-34" /><circle r="2.6" /><circle className="ring" r="7" /><text x="9" y="-29">{g.place.text}</text><text className="note" x="9" y="-14">{g.place.note}</text></g>
      </>}
    </svg>
  );
});
