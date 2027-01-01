import { memo, startTransition, useEffect, useRef, useState } from 'react';
import { Footer } from '../components/Footer';
import { Glyph } from '../components/Glyph';
import { useHere } from '../hooks/useHere';
import type { useScrollMap } from '../hooks/useScrollMap';
import { Cables, Packets } from './Cables';
import { ISLANDS } from './geography';
import { LAYOUTS, PEAK, type LayoutName } from './layout';
import { cablesOf } from './routes';
import { Stop } from './Stop';
import { Welcome } from './Welcome';

const ZOOM_STEP = 1.35;
/** As many islands as the first screen can show. */
const DRAWN_FIRST = 2;

/** Real bytes: anyone who decodes them finds the words set into Sagarmatha. */
const BYTES = [...ISLANDS.find((island) => island.carving)!.carving!.text]
  .map((letter) => letter.charCodeAt(0).toString(16))
  .join(' ')
  .match(/.{1,33}/g)!;

/** Behind everything: a glow under each island, and quiet places where the words stand. */
const Air = memo(({ name }: { name: LayoutName }) => {
  const { islands } = LAYOUTS[name];
  const wide = name === 'wide';
  const behindWelcome = wide
    ? { left: -260, top: 'calc(-120px - var(--room))', width: 1000, height: 'calc(760px + var(--room))' }
    : { left: -200, top: 'calc(-200px - var(--room))', width: 1260, height: 'calc(300px + var(--room))' };
  const behindLabel = (x: number, y: number) =>
    wide
      ? { left: x - 200, top: y - 140, width: 760, height: 500 }
      : { left: x - 260, top: y - 440, width: 1100, height: 520 };
  return (
    <div className="air" aria-hidden="true">
      <i className="quiet" style={behindWelcome} />
      {islands.map(({ label: [x, y] }, i) => (
        <i key={`quiet-${i}`} className="quiet" style={behindLabel(x, y)} />
      ))}
      {islands.map(({ x, y }, i) => (
        <i key={`glow-${i}`} className={`glow biome-${ISLANDS[i].biome}`} style={{ left: x, top: y }} />
      ))}
      {!wide && <i className="dawn" />}
    </div>
  );
});

/** False until the first picture is on screen. Whatever waits for it does not hold that picture up. */
function usePainted() {
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    let timer = 0;
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() => startTransition(() => setPainted(true)));
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, []);
  return painted;
}

/** The cables, and on wide screens the bytes beside Sagarmatha. */
const Network = memo(({ name }: { name: LayoutName }) => {
  const { w, h, islands } = LAYOUTS[name];
  const peak = name === 'wide' && islands[PEAK];
  return (
    <svg className="net" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <Cables name={name} />
      {peak &&
        BYTES.map((line, i) => (
          <text key={line} x={peak.label[0]} y={peak.label[1] + 262 + i * 22}>
            {line}
          </text>
        ))}
    </svg>
  );
});

/** Fades for good once the visitor has scrolled. The map region says the same to screen readers. */
function ScrollHint() {
  const [gone, setGone] = useState(false);
  const hint = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (gone) return;
    const frame = hint.current!.closest('.viewport')!;
    const onScroll = () => frame.scrollTop > 60 && setGone(true);
    frame.addEventListener('scroll', onScroll, { passive: true });
    return () => frame.removeEventListener('scroll', onScroll);
  }, [gone]);
  return (
    <p ref={hint} className="scroll-hint" data-gone={gone || undefined} aria-hidden="true">
      Scroll to explore
      <Glyph name="down" />
    </p>
  );
}

/** Which island is on screen, out of how many. The header marks the same one by name. */
const Progress = () => (
  <span className="progress" aria-hidden="true">
    {String(useHere() + 1).padStart(2, '0')} / {String(ISLANDS.length).padStart(2, '0')}
  </span>
);

type MapApi = ReturnType<typeof useScrollMap>['api'];
const Controls = ({ api }: { api: MapApi }) => (
  <div className="controls" role="group" aria-label="Map controls">
    <Progress />
    <button type="button" onClick={() => api.zoomBy(ZOOM_STEP)} aria-label="Zoom in">
      <Glyph name="plus" />
    </button>
    <button type="button" onClick={() => api.zoomBy(1 / ZOOM_STEP)} aria-label="Zoom out">
      <Glyph name="minus" />
    </button>
    <button type="button" onClick={api.reset} aria-label="Reset map position">
      <Glyph name="top" />
    </button>
  </div>
);

export function AtlasMap({
  map: { frame, sizer, api, onKeyDown },
  name,
  open,
  onSelect,
}: {
  map: ReturnType<typeof useScrollMap>;
  name: LayoutName;
  /** The island whose popup is open. */
  open: number | null;
  onSelect: (i: number) => void;
}) {
  const { w, islands } = LAYOUTS[name];
  const painted = usePainted();
  const cables = cablesOf(name);
  return (
    <div
      ref={frame}
      className="viewport"
      data-rest={open !== null || undefined}
      role="region"
      tabIndex={0}
      aria-label="Map of islands. Scroll to explore, plus and minus to zoom, zero to return to the start."
      onKeyDown={onKeyDown}
    >
      <div className={`chart ${name}`}>
        <Welcome />
        <div ref={sizer} className="sizer">
          <div className="world" style={{ width: w }}>
            <Air name={name} />
            <Network name={name} />
            <ol>
              {islands.map((place, i) => (
                <Stop
                  key={i}
                  index={i}
                  place={place}
                  drawn={painted || i < DRAWN_FIRST}
                  alive={painted}
                  socket={cables[i]?.socket ?? null}
                  open={i === open}
                  onSelect={onSelect}
                />
              ))}
            </ol>
            <Packets name={name} rest={open !== null} />
          </div>
        </div>
        {name === 'wide' && <ScrollHint />}
        <Controls api={api} />
      </div>
      <Footer onTop={api.reset} />
    </div>
  );
}
