import { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import { checkpoints, profile } from './data';
import { AtlasMap } from './map/AtlasMap';
import { markerAt, type LayoutName } from './map/geography';
import { SHOWN } from './map/shown';
import { useScrollMap } from './hooks/useScrollMap';
import { useSky } from './hooks/useSky';
import { Dossier } from './components/Dossier';
import { MapIndex } from './components/MapIndex';

/** The header's text links, for visitors in a hurry. The map index beside them lists every checkpoint. */
const QUICK = ['about', 'services', 'projects', 'contact'];
const CONTACT = checkpoints.findIndex((c) => c.id === 'contact');

/** Narrow screens get their own arrangement of the islands, and the dossier as a bottom sheet (see dossier.css). */
const narrow = matchMedia('(max-width: 899px)');
const useNarrow = () => useSyncExternalStore((f) => { narrow.addEventListener('change', f); return () => narrow.removeEventListener('change', f); }, () => narrow.matches);

export default function App() {
  const sheet = useNarrow(), name: LayoutName = sheet ? 'tall' : 'wide', layout = SHOWN[name];
  const map = useScrollMap(layout), { api } = map;
  const [active, setActive] = useState<number | null>(null);
  const [visited, setVisited] = useState<ReadonlySet<number>>(new Set());
  const { sky, toggle } = useSky();
  const [hint, setHint] = useState(true);
  const last = useRef(0);

  const select = useCallback((i: number) => {
    last.current = i;
    setActive(i); setHint(false); setVisited((v) => new Set(v).add(i));
    const left = layout.islands[i].x < layout.w / 2, { h } = api.get();
    if (sheet) api.flyTo(markerAt(layout, i), 0.5, Math.min(0.2, 98 / h), true); else api.flyTo(markerAt(layout, i), left ? 0.28 : 0.72, 0.46);
  }, [api, layout, sheet]);
  const closed = useCallback(() => {
    setActive(null); api.release();
    requestAnimationFrame(() => document.getElementById(`checkpoint-${last.current + 1}`)?.focus({ preventScroll: true }));
  }, [api]);
  const explore = useCallback(() => setHint(false), []);

  return (
    <div className="atlas">
      <header className="masthead">
        <h1>{profile.displayName}</h1>
        <div className="tools">
          <nav className="quick" aria-label="Sections">{checkpoints.map((c, i) => QUICK.includes(c.id) && <button key={c.id} type="button" onClick={() => select(i)}>{c.title}</button>)}</nav>
          <MapIndex api={api} onSelect={select} />
          {CONTACT >= 0 && <button type="button" className="round-button" aria-label="Contact" title="Contact" onClick={() => select(CONTACT)}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2.500 4.500h15v11h-15ZM2.500 5l7.500 6 7.500-6" /></svg>
          </button>}
        </div>
      </header>
      <main><AtlasMap map={map} name={name} active={active} visited={visited} onSelect={select} onExplore={explore} hint={hint} sky={sky} onSky={toggle} /></main>
      {active !== null && <Dossier index={active} onMove={select} onClosed={closed} />}
    </div>
  );
}
