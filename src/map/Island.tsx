import { memo, type CSSProperties } from 'react';
import { Flag } from './Flag';
import { ISLANDS } from './geography';
import { landOf, PLANS, type Block, type Land } from './terrain';

/** The drawing's frame, in the island's own units. A flag needs more room above; nothing outside the frame is painted. */
export const frameOf = (index: number, words = true) => {
  const [left, top, right, bottom] = PLANS[index].box;
  const above = words && ISLANDS[index].flag ? 110 : 70;
  return { x: left - 24, y: top - above, w: right - left + 48, h: bottom - top + above + 100 };
};

const outlines: string[] = [];
/** The whole island as one shape. Stroked behind the drawing, it shows as an outline around it. */
function outlineOf(index: number) {
  const { plates, levels, blocks } = landOf(index);
  return (outlines[index] ??= [
    ...plates.flatMap((plate) => [plate.top, plate.side]),
    ...levels.flatMap((level) => [level.top, ...level.sides]),
    ...blocks.flatMap((block) => (block.parts ? [] : [block.roof, block.left, block.right])),
  ].join(''));
}

/* ---- the parts of an island ---- */

function Shadow({ index }: { index: number }) {
  const [left, , right, bottom] = PLANS[index].box;
  const id = `floor-${index}`;
  return (
    <>
      <radialGradient className="floor" id={id}>
        <stop offset=".3" stopOpacity=".17" />
        <stop offset=".68" stopOpacity=".07" />
        <stop offset="1" stopOpacity="0" />
      </radialGradient>
      <ellipse
        cx={(left + right) / 2}
        cy={bottom - 10}
        rx={(right - left) * 0.52}
        ry="96"
        fill={`url(#${id})`}
      />
    </>
  );
}

/** Copper lines on a circuit layer, and the pads they end in. */
const Circuit = ({ wires, pads }: { wires?: string; pads?: string }) => (
  <>
    <path className="wire" d={wires} />
    <path className="pad" d={pads} />
  </>
);

/** One slab of land. `height` runs from 0 at the shore to 1 at the summit and decides its colour. */
const Level = ({ of: level, height, rise }: { of: Land['levels'][number]; height: number; rise: number }) => (
  <g className="level" style={{ '--e': `${Math.round(height * 100)}%` } as CSSProperties}>
    {height > 0 && <path className="cast" d={level.top} transform={`translate(9 ${rise + 5})`} />}
    {level.sides.map((side, i) => side && <path key={i} className={`side s${i}`} d={side} />)}
    <path className="top" d={level.top} />
    {level.lines && <path className="lines" d={level.lines} />}
    {level.water && <path className="water" d={level.water} />}
    {level.shine && <path className="shine" d={level.shine} />}
    {level.wires && <Circuit wires={level.wires} pads={level.pads} />}
    {level.trees && (
      <>
        <path className="tree shade" d={level.trees} />
        <path className="tree" d={level.trees} />
      </>
    )}
  </g>
);

/** A house, or a scene made of named parts (see scripts/terrain/scenery.ts). */
function Building({ of: block }: { of: Block }) {
  if (block.parts) {
    return (
      <g className="thing">
        {block.parts.map(([name, d], i) => (
          <path key={i} className={name} d={d} />
        ))}
      </g>
    );
  }
  return (
    <g className={block.tiled ? 'block tiled' : 'block'}>
      <path className="s0" d={block.left} />
      <path className="s2" d={block.right} />
      <path className="roof" d={block.roof} />
      {block.glass && <path className="glass" d={block.glass} />}
      {block.lit && <path className="lit" d={block.lit} />}
      {block.panel && (
        <>
          <path className="panel" d={block.panel} />
          <path className="cells" d={block.cells} />
        </>
      )}
    </g>
  );
}

/** A small sign on a line, pointing at something on the island. Its role shows while it is pointed at, or while the island's name has the keyboard. */
function Tag({
  of: { text, role, at, to },
  index,
}: {
  of: NonNullable<Land['tags']>[number];
  index: number;
}) {
  const [dx, dy] = to;
  const way = Math.sign(dx);
  const line = `M0 0L${dx} ${dy}h${way * 14}`;
  const end = at[0] + dx + way * 14;
  const [west, , east] = PLANS[index].box;
  const wide = (role.length + 6) * 12 + 14; // at its largest, on tablets
  // Near the edge of the drawing the role opens the other way, so it is never cut off. It opens away from the place itself.
  const turned = way < 0 ? end - wide < west : end + wide > east;
  return (
    <g
      className="tag"
      transform={`translate(${at[0]} ${at[1]})`}
      style={{ '--n': text.length, '--m': role.length + 6 } as CSSProperties}
    >
      <circle className="reach" r="34" />
      <path className="under" d={line} />
      <path d={line} />
      <circle className="disc" r="7.5" />
      <circle className="ring" r="6" />
      <circle r="2.4" />
      <g transform={`translate(${dx + way * 14} ${dy})`} className={way < 0 ? 'left' : undefined}>
        <rect />
        <text x={way * 8} y=".33em" textAnchor={way < 0 ? 'end' : undefined}>
          {text}
        </text>
        <g className={`role${turned ? ' turned' : ''}${dy < 0 ? ' above' : ''}`}>
          <rect />
          <text>
            <tspan className="key">Role</tspan> {role}
          </text>
        </g>
      </g>
    </g>
  );
}

/** The name of the hill, beside a pin or beside Nepal's flag. */
function PlaceName({ index }: { index: number }) {
  const [x, y] = PLANS[index].place;
  const { place, flag } = ISLANDS[index];
  const side = flag ? -11 : 9;
  return (
    <g className="place" transform={`translate(${x} ${y})`}>
      {!flag && (
        <>
          <path d="M0 0v-34" />
          <circle r="2.6" />
          <circle className="ring" r="7" />
        </>
      )}
      <text x={side} y="-29" textAnchor={flag && 'end'}>
        {place.text}
      </text>
      <text className="note" x={side} y="-14" textAnchor={flag && 'end'}>
        {place.note}
      </text>
      {flag && <Flag />}
    </g>
  );
}

function Words({ index }: { index: number }) {
  const { carving: spot, tags } = landOf(index);
  const { carving } = ISLANDS[index];
  return (
    <>
      {spot && carving && (
        <text className="carving" transform={`matrix(1 0 0 .62 ${spot[0]} ${spot[1]})`} textAnchor="middle">
          {carving.text}
        </text>
      )}
      <PlaceName index={index} />
      {tags?.map((tag) => (
        <Tag key={tag.text} of={tag} index={index} />
      ))}
    </>
  );
}

/* ---- the island ---- */

/** One island, back to front: shadow, ground layer, circuit layer, then the terrain slab by slab. `outlined` adds the outline that shows while it is pointed at or open. */
export const Island = memo(
  ({ index, words = true, outlined }: { index: number; words?: boolean; outlined?: boolean }) => {
    const { levels, plates, blocks, ties, fibre, nodes, stream, rift } = landOf(index);
    const { biome, rise } = ISLANDS[index];
    const [circuit, ground] = plates;
    const frame = frameOf(index, words);
    return (
      <svg
        className={`island biome-${biome}`}
        viewBox={`${frame.x} ${frame.y} ${frame.w} ${frame.h}`}
        aria-hidden="true"
      >
        <Shadow index={index} />
        {outlined && <path className="outline" d={outlineOf(index)} />}
        <path className="tie" d={ties} />
        <g className="ground">
          <path className="side" d={ground.side} />
          <path className="top" d={ground.top} />
        </g>
        <g className="signal">
          <path className="side" d={circuit.side} />
          <path className="top" d={circuit.top} />
          <Circuit wires={circuit.wires} pads={circuit.pads} />
          {rift?.map((d) => (
            <path key={d} className="deep" d={d} />
          ))}
        </g>
        {levels.map((level, i) => (
          <Level key={level.z} of={level} height={i / (levels.length - 1)} rise={rise} />
        ))}
        {stream && (
          <g className="stream">
            <path className="pool" d={stream.pool} />
            <path className="body" d={stream.body} />
            <path className="foam" d={stream.foam} />
            <path className="streaks" d={stream.streaks} />
          </g>
        )}
        {fibre && (
          <g className="thing">
            <path className="track" d={fibre} />
            <path className="halo" d={fibre} />
            <path className="ray" d={fibre} />
            <path className="glint" d={nodes} />
          </g>
        )}
        {blocks.map((block, i) => (
          <Building key={i} of={block} />
        ))}
        {words && <Words index={index} />}
      </svg>
    );
  },
);
