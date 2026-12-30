import { memo, useEffect, useState } from 'react';
import type { useScrollMap } from '../hooks/useScrollMap';
import { FLIGHT_MS, prefersReducedMotion } from '../hooks/useScrollMap';
import { checkpoints, welcome } from '../data';
import type { Sky } from '../hooks/useSky';
import { SkyToggle } from '../components/SkyToggle';
import { Footer } from '../components/Footer';
import { ISLANDS, markerAt, type LayoutName } from './geography';
import { SHOWN } from './shown';
import { Backdrop, Bridges, Defs, FrontClouds, IslandArt, islandBox } from './layers';
import { Route } from './Route';

const Art = memo(IslandArt);
/** The chart, sky and bridges never change, so they are drawn once per layout. */
const Behind = memo(({ name }: { name: LayoutName }) => <svg className="sheet" aria-hidden="true" viewBox={`0 0 ${SHOWN[name].w} ${SHOWN[name].h}`}><Defs /><Backdrop name={name} /></svg>);
const Spans = memo(Bridges), Clouds = memo(FrontClouds);

interface Props {
  map: ReturnType<typeof useScrollMap>; name: LayoutName; active: number | null; visited: ReadonlySet<number>;
  onSelect: (i: number) => void; onExplore: () => void; hint: boolean; sky: Sky; onSky: () => void;
}
export function AtlasMap({ map, name, active, visited, onSelect, onExplore, hint, sky, onSky }: Props) {
  const { frame, sizer, world, api, onKeyDown } = map, layout = SHOWN[name];
  const [hover, setHover] = useState<number | null>(null);
  /** The island being shown off. While a popup is open it changes only once the map has arrived, so nothing is redrawn during the move. */
  const [arrived, setArrived] = useState<number | null>(null);
  useEffect(() => {
    if (active === null) { setArrived(null); return; }
    const t = setTimeout(() => setArrived(active), prefersReducedMotion() ? 0 : FLIGHT_MS + 40);
    return () => clearTimeout(t);
  }, [active]);
  const focus = active === null ? hover : arrived;
  const [drawn, setDrawn] = useState(prefersReducedMotion), [intro] = useState(!drawn);
  useEffect(() => { const t = setTimeout(() => setDrawn(true), 3400); return () => clearTimeout(t); }, []);
  /** The buttons over the map ride up as the footer comes into view. */
  useEffect(() => api.subscribe(() => {
    const f = frame.current; if (!f) return;
    const foot = f.querySelector<HTMLElement>('.footer')!.offsetHeight, left = f.scrollHeight - f.clientHeight - f.scrollTop;
    f.parentElement!.style.setProperty('--foot', `${Math.max(0, Math.round(foot - left))}px`);
  }), [api, frame]);
  /** The invitation brings the first island to the middle and lights it up. */
  const begin = () => { api.flyTo(markerAt(layout, 0), 0.5, 0.5); document.getElementById('checkpoint-1')!.focus({ preventScroll: true }); setHover(0); onExplore(); };
  const over = `0 0 ${layout.w} ${layout.h}`;

  return (
    <div className="frame" data-open={active !== null || undefined}>
      <div ref={frame} className="viewport" role="region" tabIndex={0} aria-label="Scrolling illustrated map of floating islands, each a checkpoint. Scroll to follow the path, plus and minus to zoom, zero to return to the start."
        onKeyDown={onKeyDown} onScroll={(e) => { if (e.currentTarget.scrollTop > 60) onExplore(); }}>
        <div ref={sizer} className="sizer">
          <div ref={world} className={`world ${name}`}>
            <Behind name={name} />
            {/* Each island is its own drawing, so it can rise without redrawing the rest. The marker buttons cover keyboard and screen-reader use. */}
            {checkpoints.map((c, i) => { const b = islandBox(ISLANDS[i]), p = layout.islands[i], [cx, cy] = ISLANDS[i].centre; return (
              <svg key={c.id} className={`island biome-${ISLANDS[i].biome}`} aria-hidden="true" viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`} style={{ left: p.x + (b.x - cx) * p.s, top: p.y + (b.y - cy) * p.s, width: b.w * p.s, height: b.h * p.s }}
                data-hot={focus === i || undefined}
                onClick={() => onSelect(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(i)} onPointerLeave={() => setHover(null)}><Art index={i} id={c.id} /></svg>); })}
            <svg className="sheet over" viewBox={over} aria-hidden="true"><Spans name={name} /><Route name={name} emphasis={focus} drawn={drawn} /><Clouds name={name} /></svg>
            {(welcome.greeting || welcome.summary || welcome.availability || welcome.invite) && <div className="welcome">{welcome.greeting && <h2>{welcome.greeting}</h2>}{welcome.summary && <p>{welcome.summary}</p>}{welcome.availability && <p className="open-to">{welcome.availability}</p>}{welcome.invite && <button type="button" className="invite" onClick={begin}>{welcome.invite} <span aria-hidden="true">↓</span></button>}</div>}
            <SkyToggle sky={sky} onToggle={onSky} place={layout.lamp} />
            <ol id="checkpoints" className={intro ? 'intro' : ''}>
              {checkpoints.map((c, i) => { const [x, y] = markerAt(layout, i); return (
                <li key={c.id} style={{ left: x, top: y, animationDelay: `${0.3 + i * 0.5}s` }}>
                  <button type="button" id={`checkpoint-${i + 1}`} className="marker" aria-haspopup="dialog" aria-current={(active !== null && arrived === i) || undefined}
                    data-hot={hover === i || undefined} data-visited={visited.has(i) || undefined} data-dim={(active !== null && active !== i) || undefined}
                    onClick={() => onSelect(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(i)} onPointerLeave={() => setHover(null)}
                    onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setHover(i); }} onBlur={() => setHover(null)}>
                    <span className="disc" aria-hidden="true">{i + 1}</span>
                    <span className="name"><span className="sr">Checkpoint {i + 1}: </span><b>{c.title}</b><span className="explore" aria-hidden="true">Explore →</span></span>
                  </button>
                </li>); })}
            </ol>
          </div>
        </div>
        <Footer onSelect={onSelect} onTop={api.reset} />
      </div>
      <div className="grain" aria-hidden="true" />
      <p className="hint" data-show={hint || undefined}>Scroll to follow the path. Choose an island to open it.</p>
      <div className="controls" role="group" aria-label="Map controls">
        <button type="button" onClick={() => api.zoomBy(1.4)} aria-label="Zoom in"><svg viewBox="0 0 20 20"><path d="M10 4v12M4 10h12" /></svg></button>
        <button type="button" onClick={() => api.zoomBy(1 / 1.4)} aria-label="Zoom out"><svg viewBox="0 0 20 20"><path d="M4 10h12" /></svg></button>
        <button type="button" onClick={api.reset} aria-label="Reset map position"><svg viewBox="0 0 20 20"><path d="M5 3h10M10 17V7M6 10.5L10 6.500l4 4" /></svg></button>
      </div>
    </div>
  );
}
