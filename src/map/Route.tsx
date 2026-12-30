import { chartOf } from './shown';
import type { LayoutName } from './geography';

/** The pathway. `emphasis` is the checkpoint in focus; the leg that leads to it is redrawn bold. */
export function Route({ name, emphasis, drawn }: { name: LayoutName; emphasis: number | null; drawn: boolean }) {
  const { legs, arrows } = chartOf(name), leg = emphasis === null || !chartOf(name).legs.length ? -1 : Math.max(0, emphasis - 1);
  return (
    <g id="route">
      {!drawn && (
        <mask id="route-reveal" maskUnits="userSpaceOnUse" x="0" y="0" width="2000" height="4000">
          {legs.map((d, i) => <path key={i} className="reveal" d={d} pathLength={1} style={{ animationDelay: `${0.5 + i * 0.5}s` }} />)}
        </mask>
      )}
      <g mask={drawn ? undefined : 'url(#route-reveal)'}>
        {legs.map((d, i) => <path key={i} className="case" d={d} />)}
        {legs.map((d, i) => <path key={i} className={leg >= 0 && leg !== i ? 'dash dim' : 'dash'} d={d} />)}
        {leg >= 0 && <path key={`t${leg}`} className="trace" d={legs[leg]} pathLength={1} />}
        {arrows.map(([x, y, a], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}><path className="arrow" d="M-19-17L17 0-19 17-10 0Z" /></g>)}
      </g>
    </g>
  );
}
