import { useCallback, useEffect, useRef, useState } from 'react';
import { checkpoints } from '../data';
import { prefersReducedMotion } from '../hooks/useScrollMap';
import { sections } from './sections';

/** A few quiet map contours in the corner of the sheet. */
const RINGS = ['M420 214C352 232 300 196 262 158 214 112 166 104 150 58 142 34 150 14 158 0', 'M420 176C366 190 330 158 298 128 256 90 214 80 202 44 197 26 202 12 207 0', 'M420 138C382 148 356 124 332 100 300 68 266 60 256 32 253 20 255 10 258 0', 'M420 100C396 106 380 90 364 74 344 54 318 44 312 20 311 12 311 6 312 0', 'M420 62C408 64 400 56 392 46 382 34 368 24 366 0'];
interface Props { index: number; onMove: (i: number) => void; onClosed: () => void }

/** The one popup used by all six checkpoints. A native modal <dialog> traps focus and makes the map inert. */
export function Dossier({ index, onMove, onClosed }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), scroller = useRef<HTMLDivElement>(null), pressedOutside = useRef(false), timer = useRef(0);
  const [closing, setClosing] = useState(false);
  /** The section on the sheet. It follows `index` once the old text has faded out. */
  const [shown, setShown] = useState(index);
  const c = checkpoints[shown], Section = sections[c.id], prev = checkpoints[shown - 1], next = checkpoints[shown + 1];

  useEffect(() => { const d = dialog.current!; if (!d.open) d.showModal(); return () => clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (index === shown) return;
    const t = window.setTimeout(() => setShown(index), prefersReducedMotion() ? 0 : 110);
    return () => clearTimeout(t);
  }, [index, shown]);
  const close = useCallback(() => {
    setClosing(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => dialog.current?.close(), prefersReducedMotion() ? 0 : 190);
  }, []);
  const go = (d: number) => { const n = index + d; if (n < 0 || n >= checkpoints.length) return; onMove(n); };
  const outside = (e: React.PointerEvent | React.MouseEvent) => e.target === dialog.current;

  return (
    <dialog ref={dialog} className="dossier" data-closing={closing || undefined} data-turning={index !== shown || undefined} aria-labelledby="dossier-title"
      onCancel={(e) => { e.preventDefault(); close(); }} onClose={onClosed}
      onPointerDown={(e) => { pressedOutside.current = outside(e); }} onClick={(e) => { if (outside(e) && pressedOutside.current) close(); }}
      onKeyDown={(e) => { if ((e.target as Element).matches('input,textarea,select')) return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}>
      <div className="folder"><article className="paper" data-section={c.id}>
        <svg className="contours" viewBox="0 0 420 260" aria-hidden="true">{RINGS.map((d) => <path key={d} d={d} />)}</svg>
        <header key={`h${shown}`}><h2 id="dossier-title">{c.title}</h2></header>
        <button type="button" className="close" onClick={close} aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg></button>
        <div ref={scroller} className="content" key={`c${shown}`} tabIndex={0} role="region" aria-label={c.title}>{c.intro && <p>{c.intro}</p>}<Section /></div>
        <footer>
          <button type="button" className="prev" aria-disabled={!prev || undefined} onClick={() => go(-1)}><span className="sr">Previous: </span>{prev && `← ${prev.title}`}</button>
          <span className="step" aria-hidden="true">{shown + 1} of {checkpoints.length}</span>
          {next ? <button type="button" className="next" onClick={() => go(1)}><span className="next-word">Next: </span>{next.title} →</button>
            : <button type="button" className="next" onClick={close}>Back to the map</button>}
        </footer>
        <p className="sr" aria-live="polite">{`Checkpoint ${shown + 1} of ${checkpoints.length}: ${c.title}`}</p>
      </article></div>
    </dialog>
  );
}
