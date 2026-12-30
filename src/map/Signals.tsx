import { ISLANDS, TILT, type LayoutName } from './geography';
import { SHOWN } from './shown';

/** Bytes in the sky. They are real: anyone who decodes them finds the words carved into Sagarmatha. */
const BYTES = [...ISLANDS.find((g) => g.carving)!.carving!.lines.join(' ')].map((c) => c.charCodeAt(0).toString(16)).join(' ').match(/.{1,33}/g)!;

/**
 * What a security person would see in this sky: every island is a host on one network. Still drawings, all behind the islands.
 * The addresses come from 192.0.2.0/24, the range reserved for examples, so they never belong to anyone.
 */
export function Signals({ name }: { name: LayoutName }) {
  const { islands, w } = SHOWN[name], wide = name === 'wide';
  return <g id="signals">{islands.map((p, i) => {
    const g = ISLANDS[i], rx = (g.radius[0] + 42) * p.s, ry = (g.radius[1] * TILT + 42) * p.s, side = p.x < w / 2 ? 1 : -1;
    const on = (deg: number) => { const a = (deg * Math.PI) / 180; return [Math.round(p.x + side * Math.cos(a) * rx), Math.round(p.y + Math.sin(a) * ry)]; };
    /** A circuit trace: up from the ring, one bend at 45 degrees, then a round pad. */
    const trace = (deg: number, a: number, b: number) => { const [x, y] = on(deg); return `M${x} ${y}v${-a}l${side * b} ${-b}v-26m-5-5a5 5 0 1 0 10 0a5 5 0 1 0-10 0`; };
    const [x, y] = on(58);
    return <g key={i} className={`biome-${g.biome}`}>
      <ellipse className="ring" cx={p.x} cy={p.y} rx={rx} ry={ry} pathLength="360" /><ellipse className="ring ticks" cx={p.x} cy={p.y} rx={rx + 12} ry={ry + 12} pathLength="360" />
      {i > 0 && <path className="wire" d={trace(-112, 22, 26) + trace(-106, 36, 34) + trace(-100, 14, 34)} />}
      {wide && <><path className="wire" d={`M${x} ${y}l${side * 40} 40h${side * 96}`} /><text className="tag" x={x + side * 88} y={y + 32} textAnchor="middle">192.0.2.{i + 1}</text></>}
    </g>; })}
    {wide && islands.length === ISLANDS.length && BYTES.map((line, i) => <text key={line} className="bytes" x="985" y={2490 + i * 26}>{line}</text>)}
  </g>;
}
