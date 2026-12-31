import { memo } from 'react';
import { Flag } from './Flag';
import { ISLANDS } from './geography';
import { LANDS } from './terrain';

/** The drawing's frame, in the island's own units. A flag needs more room above; nothing outside the frame is painted. */
export const frameOf = (i: number, words = true) => {
  const [l, t, r, b] = LANDS[i].box;
  const up = words && ISLANDS[i].flag ? 110 : 70;
  return { x: l - 24, y: t - up, w: r - l + 48, h: b - t + up + 100 };
};

/** The whole island as one shape. Stroked behind the drawing, it shows as an outline around it. */
const OUTLINES = LANDS.map((l) =>
  [
    ...l.plates.flatMap((p) => [p.top, p.side]),
    ...l.levels.flatMap((v) => [v.top, ...v.sides]),
    ...l.blocks.flatMap((b) => (b.parts ? [] : [b.roof, b.left, b.right])),
  ].join(''),
);

/** One island, back to front: shadow, ground layer, circuit layer, then the terrain slab by slab. */
export const Island = memo(({ index, words = true }: { index: number; words?: boolean }) => {
  const { box, levels, plates, blocks, ties, place, carving, fibre, nodes, stream, rift, tags } =
    LANDS[index];
  const g = ISLANDS[index];
  const f = frameOf(index, words);
  const [front, back] = plates;
  return (
    <svg className={`island biome-${g.biome}`} viewBox={`${f.x} ${f.y} ${f.w} ${f.h}`} aria-hidden="true">
      <radialGradient className="floor" id={`floor-${index}`}>
        <stop offset=".3" stopOpacity=".17" />
        <stop offset=".68" stopOpacity=".07" />
        <stop offset="1" stopOpacity="0" />
      </radialGradient>
      <ellipse
        cx={(box[0] + box[2]) / 2}
        cy={box[3] - 10}
        rx={(box[2] - box[0]) * 0.52}
        ry="96"
        fill={`url(#floor-${index})`}
      />
      {words && <path className="outline" d={OUTLINES[index]} />}
      <path className="tie" d={ties} />
      <g className="ground">
        <path className="side" d={back.side} />
        <path className="top" d={back.top} />
      </g>
      <g className="signal">
        <path className="side" d={front.side} />
        <path className="top" d={front.top} />
        <path className="wire" d={front.wires} />
        <path className="pad" d={front.pads} />
        {rift?.map((d) => (
          <path key={d} className="deep" d={d} />
        ))}
      </g>
      {levels.map((l, i) => (
        <g
          key={l.z}
          className="level"
          style={{ '--e': `${Math.round((i / (levels.length - 1)) * 100)}%` } as React.CSSProperties}
        >
          {i > 0 && <path className="cast" d={l.top} transform={`translate(9 ${g.rise + 5})`} />}
          {l.sides.map((d, j) => d && <path key={j} className={`side s${j}`} d={d} />)}
          <path className="top" d={l.top} />
          {l.lines && <path className="lines" d={l.lines} />}
          {l.water && <path className="water" d={l.water} />}
          {l.wires && (
            <>
              <path className="wire" d={l.wires} />
              <path className="pad" d={l.pads} />
            </>
          )}
          {l.trees && (
            <>
              <path className="tree shade" d={l.trees} />
              <path className="tree" d={l.trees} />
            </>
          )}
        </g>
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
      {blocks.map((b, i) =>
        b.parts ? (
          <g key={i} className="thing">
            {b.parts.map(([name, d], j) => (
              <path key={j} className={name} d={d} />
            ))}
          </g>
        ) : (
          <g key={i} className={b.tiled ? 'block tiled' : 'block'}>
            <path className="s0" d={b.left} />
            <path className="s2" d={b.right} />
            <path className="roof" d={b.roof} />
            {b.glass && <path className="glass" d={b.glass} />}
            {b.lit && <path className="lit" d={b.lit} />}
            {b.panel && (
              <>
                <path className="panel" d={b.panel} />
                <path className="cells" d={b.cells} />
              </>
            )}
          </g>
        ),
      )}
      {words && (
        <>
          {carving && g.carving && (
            <text
              className="carving"
              transform={`matrix(1 0 0 .62 ${carving[0]} ${carving[1]})`}
              textAnchor="middle"
            >
              {g.carving.text}
            </text>
          )}
          {tags?.map(({ text, at: [x, y], to: [dx, dy] }) => {
            const way = Math.sign(dx);
            return (
              <g
                key={text}
                className="tag"
                transform={`translate(${x} ${y})`}
                style={{ '--n': text.length } as React.CSSProperties}
              >
                <path className="under" d={`M0 0L${dx} ${dy}h${way * 14}`} />
                <path d={`M0 0L${dx} ${dy}h${way * 14}`} />
                <circle className="disc" r="7.5" />
                <circle className="ring" r="6" />
                <circle r="2.4" />
                <g transform={`translate(${dx + way * 14} ${dy})`} className={way < 0 ? 'left' : undefined}>
                  <rect />
                  <text x={way * 8} y=".33em" textAnchor={way < 0 ? 'end' : undefined}>
                    {text}
                  </text>
                </g>
              </g>
            );
          })}
          <g className="place" transform={`translate(${place[0]} ${place[1]})`}>
            {!g.flag && <path d="M0 0v-34" />}
            {!g.flag && (
              <>
                <circle r="2.6" />
                <circle className="ring" r="7" />
              </>
            )}
            <text x={g.flag ? -11 : 9} y="-29" textAnchor={g.flag && 'end'}>
              {g.place.text}
            </text>
            <text className="note" x={g.flag ? -11 : 9} y="-14" textAnchor={g.flag && 'end'}>
              {g.place.note}
            </text>
            {g.flag && <Flag />}
          </g>
        </>
      )}
    </svg>
  );
});
