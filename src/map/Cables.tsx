import { memo, useEffect, useRef } from 'react';
import { lessMotion } from '../scroll';
import type { LayoutName } from './layout';
import { cablesOf } from './routes';

/** Glass fibre between the islands: a glow, a dark sleeve, the light inside it, and a plug where it leaves an island. */
export const Cables = memo(({ name }: { name: LayoutName }) => (
  <>
    {cablesOf(name).map(({ d, from: [x, y] }) => (
      <g key={d} className="cable">
        <path className="halo" d={d} />
        <path className="halo near" d={d} />
        <path className="sleeve" d={d} />
        <path className="core" d={d} />
        <rect className="plug" x={x - 9} y={y - 7} width="18" height="26" rx="4" />
        <path className="led" d={`M${x} ${y + 2}h.1`} />
      </g>
    ))}
  </>
));

/** Two packets go down each cable and one comes back up. When each one starts, and how long it takes for 100 units. */
const PACKETS = [
  { at: 0.1, pace: 0.85 },
  { at: 0.55, pace: 0.85 },
  { at: 0.35, pace: 1.15, back: true },
];
/** When a packet comes back to the socket it left from, the socket and the circuit beside it light up and fade. As parts of the packet's own journey, so the two never drift apart. */
const ARRIVAL: Keyframe[] = [
  { offset: 0, opacity: 1 },
  { offset: 0.07, opacity: 0.55 },
  { offset: 0.2, opacity: 0 },
  { offset: 0.975, opacity: 0 },
  { offset: 1, opacity: 1 },
];
/**
 * The packets. Only `transform` and `opacity` change, so the graphics chip moves them and nothing is drawn again.
 * Only the cables on screen are alive. They rest while a popup is open, and stand still for visitors who asked for less motion.
 */
export const Packets = memo(({ name, rest }: { name: LayoutName; rest: boolean }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (rest) return;
    const still = lessMotion();
    const cables = cablesOf(name);
    const rows = [...box.current!.children] as HTMLElement[];
    const stops = box.current!.closest('.world')!.querySelectorAll('.stop');
    const start = (run: Animation, at: number) => {
      run.pause();
      run.currentTime = (run.effect!.getTiming().duration as number) * at;
      return run;
    };
    const runs = rows.map((row, i) => [
      ...[...row.querySelectorAll('i')].map((p, j) => {
        const { frames, length } = cables[i];
        const { at, pace, back } = PACKETS[j];
        const duration = length * pace * 10;
        const run = p.animate(frames, {
          duration,
          iterations: still ? 1 : Infinity,
          direction: back ? 'reverse' : 'normal',
        });
        return start(run, at);
      }),
      ...(still
        ? []
        : [row.querySelector('u'), stops[i].querySelector('.spark')].map((light) => {
            const { at, pace } = PACKETS.find((p) => p.back)!;
            const duration = cables[i].length * pace * 10;
            return start(light!.animate(ARRIVAL, { duration, iterations: Infinity }), at);
          })),
    ]);
    const watch = new IntersectionObserver(
      (seen) =>
        seen.forEach(({ target, isIntersecting }) => {
          const i = rows.indexOf(target.parentElement!);
          rows[i].toggleAttribute('data-on', isIntersecting);
          if (!still) runs[i].forEach((r) => (isIntersecting ? r.play() : r.pause()));
        }),
      { root: box.current!.closest('.viewport') },
    );
    rows.forEach((r) => watch.observe(r.querySelector('b')!));
    return () => {
      watch.disconnect();
      runs.flat().forEach((r) => r.cancel());
      rows.forEach((r) => r.removeAttribute('data-on'));
    };
  }, [name, rest]);
  // <b> is an empty box as tall as the cable: what is watched to know whether a cable is on screen.
  return (
    <div ref={box} className="packets" aria-hidden="true">
      {cablesOf(name).map(({ d, from: [x, y], length }) => (
        <div key={d}>
          <b style={{ left: x, top: y, height: length * 0.8 }} />
          <u style={{ left: x, top: y + 2 }} />
          {PACKETS.map((p) => (
            <i key={p.at} />
          ))}
        </div>
      ))}
    </div>
  );
});
