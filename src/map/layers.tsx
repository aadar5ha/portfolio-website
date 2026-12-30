import { Fragment } from 'react';
import terrain from './generated/terrain.json';
import * as G from './geography';
import { chartOf, SHOWN } from './shown';
import { smoothPath } from './geometry';
import { LandmarkArt } from './Landmarks';
import { Signals } from './Signals';
import { Trees } from './Trees';
import type { Checkpoint } from '../../cms/schema';

/* Every layer is its own component and its own SVG group. */
type Land = (typeof terrain.islands)[number];
interface LayerProps { land: Land; geo: G.Island }

export const Defs = () => (
  <defs>
    {/* Peaks fade into the land at their feet instead of ending on a hard line. */}
    <linearGradient id="foot" x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stopColor="#fff" /><stop offset="1" stopColor="#000" /></linearGradient>
    <mask id="feet" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#foot)" /></mask>
    <linearGradient id="fall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="fall-a" /><stop offset=".55" className="fall-b" stopOpacity=".85" /><stop offset="1" className="fall-c" stopOpacity="0" /></linearGradient>
    <linearGradient id="beam"><stop offset="0" stopColor="#fff3b8" stopOpacity=".55" /><stop offset="1" stopColor="#fff3b8" stopOpacity="0" /></linearGradient>
    <radialGradient id="shadow"><stop offset="0" className="shadow-a" stopOpacity=".34" /><stop offset="1" className="shadow-a" stopOpacity="0" /></radialGradient>
    <g id="cloud"><path className="cloud" d="M-92 18C-104 6-88-8-72-4-68-24-40-30-28-16-16-40 22-38 30-14 46-26 70-16 68 0 86-4 98 10 88 18 60 24-62 24-92 18Z" /><path className="cloud-ink" d="M-60 6c4-10 18-12 26-4M-8-10c8-10 24-8 28 4M44 2c6-6 14-4 18 2M-74 22H70M-50 28H36" /></g>
    <g id="house"><path className="cast" d="M-6 1L1 1 9-2 15 0 8 3-4 3Z" /><path className="hw" d="M-6 0V-6L-3-10 0-6V0Z" /><path className="hl lit" d="M-4.200-1.500V-5H-1.800V-1.500Z" /><path className="hs" d="M0 0L7-2.500V-8L0-6Z" /><path className="hr" d="M-3-10.300L4-12.300 8.300-7.700 1-5.500Z" /></g>
  </defs>
);

/** 170 stars scattered evenly by the golden ratio, drawn as five shapes, one per brightness. */
const stars = (w: number, h: number) => [0, 1, 2, 3, 4].map((b) => Array.from({ length: 34 }, (_, j) => { const i = j * 5 + b, r = +(1.1 + ((i * 7) % 5) * 0.42).toFixed(2); return `M${Math.round(((i * 0.618034) % 1) * w) - r} ${Math.round(((i + 0.5) / 170) * h)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`; }).join(''));
/** Fairy lights around a balloon: along its rim, then across the middle. */
const BULBS = [[0, -70], [-20, -62], [-31, -46], [-30, -28], [-20, -10], [-8, 4], [8, 4], [20, -10], [30, -28], [31, -46], [20, -62], [-17, -37], [0, -34], [17, -37]];
const at = (p: G.Place) => `translate(${p.x} ${p.y}) scale(${p.s})`;
/** Hanging rock: six flat shades of facet, light to dark. */
const Rock = ({ rock }: { rock: Land['rock'] }) => (
  <g className="rock"><path className="k4" d={rock.back} />{rock.shades.map((d, i) => <path key={i} className={`k${i}`} d={d} />)}<path className="rock-line" d={rock.outline} /></g>
);

/* ------------------------------------------------ the chart below and the sky between */
export function Backdrop({ name }: { name: G.LayoutName }) {
  const l = SHOWN[name], c = l.compass, step = 200;
  return <>
    <g className="l-grid grid">
      {Array.from({ length: Math.floor(l.w / step) }, (_, i) => <path key={i} d={`M${(i + 1) * step} -600V${l.h}`} />)}
      {Array.from({ length: Math.floor(l.h / step) }, (_, i) => <path key={i} d={`M0 ${(i + 1) * step}H${l.w}`} />)}
    </g>
    <path className="rhumb" d={Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8 + 0.196; return `M${c.x} ${c.y}L${Math.round(c.x + Math.cos(a) * 4200)} ${Math.round(c.y + Math.sin(a) * 4200)}`; }).join('')} />
    <g className="night-only" id="night-sky">
      {stars(l.w, l.h).map((d, i) => <path key={i} className="star" d={d} opacity={0.35 + i * 0.15} />)}
    </g>
    <g id="shadows">{l.islands.map((p, i) => <ellipse key={i} fill="url(#shadow)" cx={p.x + 40 * p.s} cy={p.y + (G.ISLANDS[i].radius[1] * G.TILT + G.ISLANDS[i].depth + 45) * p.s} rx={G.ISLANDS[i].radius[0] * p.s} ry={46 * p.s} />)}</g>
    <Signals name={name} />
    <g id="compass" transform={at(c)}>
      <circle className="plate" r="54" />
    <circle className="ring" r="54" /><circle className="ring" r="49" /><circle className="ring" r="20" />
    {Array.from({ length: 32 }, (_, i) => <path key={i} className="thin" d={`M0-49V${i % 4 ? -45 : -41}`} transform={`rotate(${i * 11.25})`} />)}
    {[45, 135, 225, 315].map((a) => <g key={a} transform={`rotate(${a})`}><path className="lt" d="M0-34L-6-8 0 0Z" /><path className="dk" d="M0-34L6-8 0 0Z" /></g>)}
    {[0, 90, 180, 270].map((a) => <g key={a} transform={`rotate(${a})`}><path className="lt" d="M0-62L-8-9 0 0Z" /><path className={a ? 'dk' : 'dk n'} d="M0-62L8-9 0 0Z" /></g>)}
    <text y="-68" textAnchor="middle">N</text>
    </g>
    {l.name.text && <text className="sky-name l-names" x={l.name.x} y={l.name.y} textAnchor="middle">{l.name.text}</text>}
    {l.name.note && <text className="sky-note" x={l.name.x} y={l.name.y + 30} textAnchor="middle">{l.name.note}</text>}
    <g id="clouds">{l.clouds.filter((q) => !q.front).map((q, i) => <use key={i} href="#cloud" transform={at(q)} />)}</g>
    <g id="rocks">{l.rocks.map((q, i) => { const k = terrain.chart[name].rocks[i]; return (
      <g key={i} className="biome-valley" transform={at(q)}><Rock rock={k.rock} /><path className="rock-top" transform={`scale(1 ${G.TILT})`} d={k.coast} />
        <g className="l-woods"><Trees of={k.trees.map(([x, y, t]) => [x, y, 1, t] as const)} /></g></g>); })}</g>
    <g id="planes">{l.planes.map((q, i) => <g key={i} className="lm" transform={at(q)}>
      <path className="flight" d="M-190 34C-140 4-90 22-44 6" /><path className="r2" d="M-34-2L22-7C34-7 38 1 30 5L-30 8Z" /><path className="r2" d="M-34-2L-42-16H-33L-24-3Z" />
      <path className="wood" d="M-12-20H24L20-16H-16Z" /><path className="wood" d="M-14 5H24L18 11H-20Z" /><path className="thin" d="M-6-16L-8 5M16-16L12 5" /><path className="thin bold" d="M36-10V8" /><circle className="gold" cx="-20" cy="2" r="2.500" /><path className="dark" d="M2-7a5 5 0 0 1 10-1Z" />
      <g className="night-only"><path fill="url(#beam)" stroke="none" d="M38-1L150-26V30Z" /><path className="lit-hull" stroke="none" d="M2-7a5 5 0 0 1 10-1Z" />{[-26, -19, -12, -5].map((x) => <circle key={x} className="lit-hull" stroke="none" cx={x} cy="1" r="1.900" />)}
        <circle className="bulb nav-red" cx="-15" cy="-18" r="3.200" /><circle className="bulb nav-green b1" cx="24" cy="-18" r="3.200" /><circle className="bulb strobe b2" cx="-38" cy="-17" r="3" /><circle className="bulb nav-red b1" cx="2" cy="12" r="2.600" /></g></g>)}</g>
    <g id="balloons">{l.balloons.map((q, i) => <g key={i} className="lm" transform={at(q)}>
      <path className="wall" d="M0-70C-34-70-40-34-24-14L-8 4H8L24-14C40-34 34-70 0-70Z" /><path className="r1" d="M0-70C-14-60-16-24-8 4H8C16-24 14-60 0-70Z" /><path className="r1s" d="M0-70C34-70 40-34 24-14L8 4C22-24 18-58 0-70Z" />
      <path className="thin" d="M-8 4L-6 16M8 4L6 16" /><path className="wood" d="M-7 16H7L5 26H-5Z" />
      <g className="night-only"><circle className="lamp-glow" cy="6" r="15" /><path className="lamp" d="M0-3C5 3 4 10 0 10S-5 3 0-3Z" />
        {[0, 1, 2].map((b) => <path key={b} className={`bulb b${b}`} d={BULBS.filter((_, j) => j % 3 === b).map(([x, y]) => `M${x - 3} ${y}a3 3 0 1 0 6 0a3 3 0 1 0-6 0`).join('')} />)}</g></g>)}</g>
  </>;
}
export const FrontClouds = ({ name }: { name: G.LayoutName }) => <g>{SHOWN[name].clouds.filter((q) => q.front).map((q, i) => <use key={i} href="#cloud" transform={at(q)} />)}</g>;

/** Rope bridges between the islands. */
export function Bridges({ name }: { name: G.LayoutName }) {
  const c = chartOf(name);
  return <g id="bridges">
    {c.spans.map((d, i) => <g key={i}><path className="b-under" d={d} /><path className="b-edge" d={d} /><path className="b-deck" d={d} /><path className="b-plank" d={d} /></g>)}
    {c.posts.map(([x, y], i) => <g key={i}><path className="b-post" d={`M${x - 12} ${y + 5}v-19M${x + 12} ${y + 5}v-19`} />
      <g className="night-only">{[-12, 12].map((d) => <Fragment key={d}><circle className="lamp-glow" cx={x + d} cy={y - 16} r="17" /><circle className="lamp" cx={x + d} cy={y - 16} r="4.500" /></Fragment>)}</g></g>)}
  </g>;
}

/* ------------------------------------------------ one island, back to front */
const Terrain = ({ land }: LayerProps) => (
  <g className="terrain">
    <path className="t0" d={land.coast} />
    {land.tints.map((d, i) => <path key={i} className={`t${i + 1}`} d={d} />)}
    <path className="stipple" d={land.stipple} />
    <g className="l-contours">{[false, true].map((major) => <path key={String(major)} className={major ? 'contour major' : 'contour'} d={land.contourLines.filter((c) => !!c.major === major).map((c) => c.d).join('')} />)}<path className="hachure" d={land.hachures} /></g>
  </g>
);
const Fields = ({ land }: LayerProps) => (
  <g className="fields">{[0, 1, 2].map((c) => <path key={c} className={`parcel p${c}`} d={land.parcels.filter((p) => p.c === c).map((p) => p.d).join('')} />)}<path className="furrow" d={land.parcels.map((p) => p.furrows).join('')} /></g>
);
const Rivers = ({ land, geo }: LayerProps) => (
  <g className="rivers">
    {land.rivers.map((r, i) => <path key={i} className="bank" d={r.banks} />)}
    {land.rivers.map((r, i) => <path key={i} className="water" d={r.fill} />)}
    {geo.ponds.map((p, i) => <g key={i}><ellipse className="lake" cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} /><path className="ripple" d={`M${p.x - p.rx * 0.4} ${p.y - 3}h${p.rx * 0.5}M${p.x - p.rx * 0.1} ${p.y + 4}h${p.rx * 0.5}`} /></g>)}
  </g>
);
const Roads = ({ geo }: LayerProps) => (
  <g className="l-roads roads">
    {geo.trails.map((t, i) => <path key={i} className="trail" d={smoothPath(t)} />)}
    {geo.roads.map((t, i) => <path key={i} className="road-case" d={smoothPath(t)} />)}
    {geo.roads.map((t, i) => <path key={i} className="road" d={smoothPath(t)} />)}
  </g>
);
const RiverBridges = ({ land }: LayerProps) => (
  <g className="river-bridges">{land.bridges.map((b, i) => (
    <g key={i} transform={`translate(${b.x} ${b.y}) rotate(${b.a})`}>
      <path className="deck" d={`M${-b.s / 2}-5h${b.s}v10h${-b.s}Z`} />
      <path className="rail" d={`M${-b.s / 2 - 3}-8l3 3h${b.s}l3-3M${-b.s / 2 - 3} 8l3-3h${b.s}l3 3`} />
    </g>))}</g>
);
const Mountains = ({ land, geo }: LayerProps) => (
  <g className="mountains">{land.peaks.map((p, i) => { const top = geo.sagarmatha && i === land.peaks.length - 1; return (
    <g key={i} className={top ? 'sagarmatha' : undefined} mask="url(#feet)">
      <path className="body" d={p.body} /><path className="shade" d={p.shade} />
      {top && <><clipPath id="sagarmatha-body"><path d={p.body} /></clipPath><path className="band" clipPath="url(#sagarmatha-body)" d={geo.sagarmatha} /></>}
      <path className="snow" d={p.snowL} /><path className="snow lee" d={p.snowR} />
      <path className="hatch" d={p.hatch} /><path className="crag" d={p.ink} /><path className="ridge" d={p.ridge} /><path className="outline" d={p.line} />
    </g>); })}</g>
);
const Forests = ({ land, geo }: LayerProps) => (
  <g className="l-woods forests">
    <path className="floor" transform={`matrix(1 0 0 ${G.TILT} 0 ${geo.centre[1] * (1 - G.TILT)})`} d={land.forestFloor} />
    <Trees of={land.trees as [number, number, number, number][]} />
  </g>
);
const CLUSTER = [[-12, 0], [8, -5], [20, 6], [-2, 9], [-24, 7]];
const Settlements = ({ geo }: LayerProps) => (
  <g className="settlements">
    {geo.settlements.map((s, i) => CLUSTER.slice(0, s.n).sort((a, b) => a[1] - b[1]).map(([dx, dy], j) => <use key={`${i}-${j}`} href="#house" transform={`translate(${s.x + dx} ${s.y + dy}) scale(1.25)`} />))}
    {geo.viewpoints.map((v) => <g key={v.elev} className="viewpoint" transform={`translate(${v.x} ${v.y})`}><path d="M0-9L8.5 6H-8.5Z" /><circle r="1.7" cy="1" /></g>)}
  </g>
);
const Labels = ({ geo }: LayerProps) => (
  <g className="l-names labels">
    {geo.labels.map((l) => <text key={l.text} className={l.kind} x={l.x} y={l.y} textAnchor="middle">{l.text}</text>)}
    {geo.viewpoints.map((v) => <text key={v.elev} className="view" x={v.x + 13} y={v.y + 5}>{v.elev} m</text>)}
    {geo.spots.map((s) => <g key={s.v} className="spot"><circle cx={s.x} cy={s.y} r="1.8" /><text x={s.x + 6} y={s.y + 4}>{s.v}</text></g>)}
  </g>
);

const PAD = 90;
/** The drawing's own frame, in island plan units. */
export const islandBox = (g: G.Island) => { const top = g.radius[1] * G.TILT + 130; return { x: g.centre[0] - g.radius[0] - PAD, y: g.centre[1] - top, w: 2 * (g.radius[0] + PAD), h: top + g.radius[1] * G.TILT + g.depth * 1.35 + 60 }; };

/** Corner brackets that close around the island you point at. */
const lock = ({ centre: [x, y], radius: [rx, ry] }: G.Island) => { const l = x - rx - 22, r = x + rx + 22, t = y - ry * G.TILT - 34, b = y + ry * G.TILT + 56, n = 40; return `M${l} ${t + n}v${-n}h${n}M${r - n} ${t}h${n}v${n}M${r} ${b - n}v${n}h${-n}M${l + n} ${b}h${-n}v${-n}`; };

export function IslandArt({ index, id }: { index: number; id: Checkpoint['id'] }) {
  const geo = G.ISLANDS[index], land = terrain.islands[index], [, cy] = geo.centre, up = (y: number) => cy + (y - cy) * G.TILT;
  /** The same island with everything that stands upright moved onto the tilted ground. */
  const lift = <T extends { y: number }>(l: T[]) => l.map((o) => ({ ...o, y: up(o.y) }));
  const flat = { geo, land }, stood = { land, geo: { ...geo, settlements: lift(geo.settlements), viewpoints: lift(geo.viewpoints), spots: lift(geo.spots), labels: geo.labels.map((o) => ({ ...o, y: up(o.y) - (o.kind === 'place' ? 4 : 0) })) } };
  return <>
    <clipPath id={`coast-${index}`}><path d={land.coast} /></clipPath>
    <path className="lock" d={lock(geo)} />
    <path className="glow" d={land.rock.outline} />
    <Rock rock={land.rock} />
    <path className="lip" d={land.rock.lip} />
    <g transform={`matrix(1 0 0 ${G.TILT} 0 ${cy * (1 - G.TILT)})`}>
      <path className="glow" d={land.coast} />
      <g clipPath={`url(#coast-${index})`}><Terrain {...flat} /><Fields {...flat} /><Rivers {...flat} /><Roads {...flat} /><path className="beach" d={land.coast} /><RiverBridges {...flat} /></g>
      <path className="coast" d={land.coast} />
    </g>
    <g className="falls">{land.falls.map((f, i) => <g key={i}><path fill="url(#fall)" d={f.d} /><path className="ripple" d={f.streaks} /></g>)}</g>
    <Mountains {...stood} />{geo.carving && <text className="carving" transform={`translate(${geo.carving.x} ${geo.carving.y}) rotate(-7)`} textAnchor="middle">{geo.carving.lines.map((t, i) => <tspan key={t} x="0" dy={i ? '1.05em' : 0}>{t}</tspan>)}</text>}<Forests {...stood} /><Settlements {...stood} />
    <g transform={`translate(${geo.marker[0] + geo.landmark.dx} ${up(geo.marker[1]) + geo.landmark.dy}) scale(${geo.landmark.s})`}><LandmarkArt id={id} /></g>
    <Labels {...stood} />
  </>;
}
