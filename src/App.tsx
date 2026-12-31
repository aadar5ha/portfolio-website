import { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import { Dossier } from './components/Dossier';
import { Header } from './components/Header';
import { useScrollMap } from './hooks/useScrollMap';
import { AtlasMap } from './map/AtlasMap';
import { LAYOUTS } from './map/layout';

/** Narrow screens get their own arrangement of the islands, and popups that fill the screen (see dossier.css). */
const narrow = matchMedia('(max-width: 899px)');
const watchNarrow = (onChange: () => void) => {
  narrow.addEventListener('change', onChange);
  return () => narrow.removeEventListener('change', onChange);
};

export default function App() {
  const phone = useSyncExternalStore(watchNarrow, () => narrow.matches);
  const name = phone ? 'tall' : 'wide';
  const layout = LAYOUTS[name];
  const map = useScrollMap(layout);
  const { api } = map;
  const [active, setActive] = useState<number | null>(null);
  const last = useRef(0);

  /** The map moves to the island behind the popup, so visitors find themselves there when they close it. */
  const select = useCallback(
    (i: number) => {
      last.current = i;
      setActive(i);
      const place = layout.islands[i];
      if (place) api.show(layout.w / 2, place.y + 80);
    },
    [api, layout],
  );
  const closed = useCallback(() => {
    setActive(null);
    requestAnimationFrame(() =>
      document.getElementById(`checkpoint-${last.current + 1}`)?.focus({ preventScroll: true }),
    );
  }, []);

  return (
    <div className="atlas">
      <Header onSelect={select} />
      <main>
        <AtlasMap map={map} name={name} open={active} onSelect={select} />
      </main>
      {active !== null && <Dossier index={active} phone={phone} onMove={select} onClosed={closed} />}
    </div>
  );
}
