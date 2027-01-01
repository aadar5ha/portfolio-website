import { memo, type CSSProperties } from 'react';
import { weakDevice } from '../scroll';
import { frameOf } from './Island';
import { PLANS, type Moving } from './terrain';

/** A small drawing laid exactly over its place on the island. */
function Layer({ index, of: [kind, x, y, w, h, d], beat }: { index: number; of: Moving; beat?: number }) {
  const frame = frameOf(index);
  const style = {
    left: `${((x - frame.x) / frame.w) * 100}%`,
    top: `${((y - frame.y) / frame.h) * 100}%`,
    width: `${(w / frame.w) * 100}%`,
    height: `${(h / frame.h) * 100}%`,
    '--beat': beat,
  } as CSSProperties;
  return (
    <svg className={kind} viewBox={`${x} ${y} ${w} ${h}`} style={style}>
      {d && <path d={d} />}
    </svg>
  );
}

/**
 * What moves on an island: turbines, mast lamps, a window here and there, status lights. Styled in alive.css.
 * Each is a tiny layer above the drawing. Only `transform` and `opacity` change, so the graphics chip moves them and the island is never drawn again.
 * Without movement nothing is missing: the picture underneath is complete, apart from the blades, which then stand still.
 */
export const Alive = memo(({ index }: { index: number }) => {
  const all = PLANS[index].alive;
  const shown = weakDevice ? all.filter(([kind]) => kind === 'rotor' || kind === 'beacon') : all;
  return (
    <div className="alive" aria-hidden="true">
      {shown.map((one, i) => (
        // the beat sets everything a little apart, so nothing ever blinks in step
        <Layer key={i} index={index} of={one} beat={(index * 5 + i * 7) % 11} />
      ))}
    </div>
  );
});

/** The circuit lines beside a socket. Cables.tsx lights them for a moment when a packet arrives. */
export const Spark = memo(({ index, side }: { index: number; side: 0 | 1 }) => (
  <div className="alive" aria-hidden="true">
    <Layer index={index} of={PLANS[index].sparks[side]} />
  </div>
));
