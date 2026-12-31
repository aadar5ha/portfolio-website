import type { useScrollMap } from '../hooks/useScrollMap';
import { checkpoints, holds, welcome } from '../data';
import { slug } from '../components/useShell';
import { Footer } from '../components/Footer';
import { ISLANDS } from './geography';
import { frameOf, Island } from './Island';
import { LAYOUTS, PEAK } from './layout';

/** Real bytes: anyone who decodes them finds the words set into Sagarmatha. */
const BYTES = [...ISLANDS.find((g) => g.carving)!.carving!.text].map((c) => c.charCodeAt(0).toString(16)).join(' ').match(/.{1,33}/g)!;

interface Props { map: ReturnType<typeof useScrollMap>; name: keyof typeof LAYOUTS; open: number | null; onSelect: (i: number) => void }
export function AtlasMap({ map, name, open, onSelect }: Props) {
  const { frame, sizer, api, onKeyDown } = map, { w, h, islands } = LAYOUTS[name], wide = name === 'wide';
  /** On wide screens one quiet line joins the islands: out of one ground layer, one bend, and on behind the next. It never moves. */
  const links = islands.slice(1).map((b, i) => { const a = islands[i], d = Math.sign(b.x - a.x), x = a.x + d * 60, y = a.y + 380 * a.s, end = b.x - d * 60, run = Math.abs(end - x); return `M${x} ${y}v24l${d * run} ${run * 0.36}V${b.y}`; }).join('');
  return (
    <div ref={frame} className="viewport" role="region" tabIndex={0} aria-label="Map of islands. Scroll to explore, plus and minus to zoom, zero to return to the start." onKeyDown={onKeyDown}>
      <div className={`chart ${name}`}>
        {(welcome.greeting || welcome.summary || welcome.availability || welcome.invite) && <div className="welcome">
          {welcome.greeting && <h2>{welcome.greeting}</h2>}{welcome.summary && <p>{welcome.summary}</p>}{welcome.availability && <p className="open-to">{welcome.availability}</p>}
          {welcome.invite && <button type="button" className="invite" onClick={() => document.getElementById('checkpoint-1')!.focus()}>{welcome.invite}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M5 11l5 5 5-5" /></svg></button>}
        </div>}
        <div ref={sizer} className="sizer"><div className="world" style={{ width: w }}>
          <div className="air" aria-hidden="true">
            {wide ? <i className="quiet" style={{ left: -260, top: 'calc(-120px - var(--room))', width: 1000, height: 'calc(760px + var(--room))' }} /> : <i className="quiet" style={{ left: -200, top: 'calc(-200px - var(--room))', width: 1260, height: 'calc(300px + var(--room))' }} />}
            {islands.map(({ label: [x, y] }, i) => <i key={i} className="quiet" style={wide ? { left: x - 200, top: y - 130, width: 760, height: 470 } : { left: x - 260, top: y - 110, width: 1100, height: 460 }} />)}
            {islands.map((p, i) => <i key={i} className={`glow biome-${ISLANDS[i].biome}`} style={{ left: p.x, top: p.y }} />)}
            {!wide && <i className="dawn" />}
          </div>
          {wide && <svg className="net" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true"><path d={links} />{islands[PEAK] && BYTES.map((t, i) => <text key={t} x={islands[PEAK].label[0]} y={islands[PEAK].label[1] + 250 + i * 22}>{t}</text>)}</svg>}
          <ol>{checkpoints.slice(0, islands.length).map((c, i) => { const p = islands[i], f = frameOf(i); return (
            <li key={c.id} className={`stop biome-${ISLANDS[i].biome}`} data-open={i === open || undefined}>
              <div className="land" style={{ left: p.x + f.x * p.s, top: p.y + f.y * p.s, width: f.w * p.s, height: f.h * p.s }} onClick={() => onSelect(i)}><Island index={i} /></div>
              <button type="button" id={`checkpoint-${i + 1}`} className="label" aria-haspopup="dialog" style={{ left: p.label[0], top: p.label[1] }} onClick={() => onSelect(i)}>
                <span className="no" aria-hidden="true">0{i + 1}</span><b>{c.title}</b>
                <span className="address" aria-hidden="true">192.0.2.{i + 1} ~/{slug(c.title)}</span>
                {holds[c.id] && <span className="holds">{holds[c.id]}</span>}<span className="open" aria-hidden="true">Open<svg viewBox="0 0 20 20"><path d="M4 10h12M11 5l5 5-5 5" /></svg></span>
              </button>
            </li>); })}</ol>
        </div></div>
        <div className="controls" role="group" aria-label="Map controls">
          <button type="button" onClick={() => api.zoomBy(1.35)} aria-label="Zoom in"><svg viewBox="0 0 20 20"><path d="M10 4v12M4 10h12" /></svg></button>
          <button type="button" onClick={() => api.zoomBy(1 / 1.35)} aria-label="Zoom out"><svg viewBox="0 0 20 20"><path d="M4 10h12" /></svg></button>
          <button type="button" onClick={api.reset} aria-label="Reset map position"><svg viewBox="0 0 20 20"><path d="M5 3.5h10M10 17V7M6 11l4-4 4 4" /></svg></button>
        </div>
      </div>
      <Footer onTop={api.reset} />
    </div>
  );
}
