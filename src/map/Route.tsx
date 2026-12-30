import { chartOf } from './shown';
import type { LayoutName } from './geography';

/** The pathway. `emphasis` is the checkpoint in focus; the leg that leads to it is redrawn bold. */
export function Route({ name, emphasis }: { name: LayoutName; emphasis: number | null }) {
  const { legs, arrows } = chartOf(name), leg = emphasis === null || !legs.length ? -1 : Math.max(0, emphasis - 1);
  return (
    <g id="route">
      {legs.map((d, i) => <g key={i} className="leg" style={{ animationDelay: `${0.5 + i * 0.5}s` }}><path className="case" d={d} /><path className={leg >= 0 && leg !== i ? 'dash dim' : 'dash'} d={d} /><path className="arrow" d="M-19-17L17 0-19 17-10 0Z" transform={`translate(${arrows[i][0]} ${arrows[i][1]}) rotate(${arrows[i][2]})`} /></g>)}
      {leg >= 0 && <path key={leg} className="trace" d={legs[leg]} pathLength={1} />}
    </g>
  );
}
