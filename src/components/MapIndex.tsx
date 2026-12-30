import { useEffect, useRef, useState } from 'react';
import { checkpoints } from '../data';
import type { MapApi } from '../hooks/useScrollMap';
import { Legend, ScaleBar } from './Legend';

interface Props { api: MapApi; onSelect: (i: number) => void }

export function MapIndex({ api, onSelect }: Props) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current!.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current!.focus(); } };
    addEventListener('pointerdown', away); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="index" ref={box}>
      <button ref={button} type="button" className="round-button" aria-label="Map index" title="Map index" aria-expanded={open} aria-controls="map-index" onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2.500 5l5-2 5 2 5-2v12l-5 2-5-2-5 2ZM7.500 3v12M12.500 5v12" /></svg>
      </button>
      <div id="map-index" className="index-panel" hidden={!open}>
        <nav aria-label="Checkpoints"><ol>
          {checkpoints.map((c, i) => <li key={c.id}><button type="button" onClick={() => { setOpen(false); onSelect(i); }}><span className="disc" aria-hidden="true">{i + 1}</span><span><b>{c.title}</b></span></button></li>)}
        </ol></nav>
        <details><summary>Legend</summary><Legend /><ScaleBar api={api} /></details>
        <p className="note">A fictional region. Not for navigation.</p>
      </div>
    </div>
  );
}
