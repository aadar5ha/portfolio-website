import { useCallback, useEffect, useRef, useState } from 'react';
import type { SectionId } from '../../cms/schema';
import { checkpoints, profile, projects, skills } from '../data';
import { prefersReducedMotion } from '../hooks/useScrollMap';
import { Prompt } from './Prompt';
import { sections } from './sections';
import { Shell, slug } from './Shell';

/** The command that "opens" each section: cat reads one file, ls lists a folder. The note says so for people new to Linux. */
const COMMANDS: Record<SectionId, [command: string, end: string, note: string]> = {
  about: ['cat', '.txt', 'about me'], services: ['ls', '/', 'my path so far'], projects: ['ls', '/', 'what I built and what I know'],
  credentials: ['ls', '/', 'list my certificates and awards'], documents: ['ls', '/', 'list my documents'], contact: ['cat', '.txt', 'read how to reach me'],
};
interface Props { index: number; onMove: (i: number) => void; onClosed: () => void }

/** The one popup used by all six checkpoints. A native modal <dialog> traps focus and makes the map inert. */
export function Dossier({ index, onMove, onClosed }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), pressedOutside = useRef(false), timer = useRef(0);
  const [closing, setClosing] = useState(false);
  /** The section on the sheet. It follows `index` once the old text has faded out. */
  const [shown, setShown] = useState(index);
  const c = checkpoints[shown], Section = sections[c.id], prev = checkpoints[shown - 1], next = checkpoints[shown + 1];
  // The popup with skills and projects has a heading for each, so the first is just "Projects", whatever the island is called.
  const both = c.id === 'projects' && skills.length > 0 && projects.length > 0, heading = both ? 'Projects' : c.title, [command, end, about] = COMMANDS[c.id], note = both ? 'what I built' : about;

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
        <div className="bar" aria-hidden="true"><svg viewBox="0 0 24 20"><rect x="1" y="1" width="22" height="18" rx="3" /><path d="M6 6.500l4 3.500-4 3.500M12.500 14H18" /></svg><span>{profile.displayName}@portfolio: ~/{slug(c.title)}</span></div>
        <button type="button" className="close" onClick={close} aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg></button>
        <div className="content" tabIndex={0} role="region" aria-label={c.title}>
          <div className="page" key={shown}><Section head={<header className="head"><Prompt run={`${command} ${slug(heading)}${end}`} note={note} /><h2 id="dossier-title">{heading}</h2>{c.intro && <p>{c.intro}</p>}</header>} /></div>
          <Shell index={shown} onOpen={onMove} onExit={close} />
        </div>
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
