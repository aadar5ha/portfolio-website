import { useCallback, useEffect, useRef, useState } from 'react';
import type { SectionId } from '../../cms/schema';
import { checkpoints, profile, slug } from '../data';
import { ISLANDS } from '../map/geography';
import { Island } from '../map/Island';
import { lessMotion } from '../scroll';
import { sections } from '../sections';
import { Glyph } from './Glyph';
import { useShell } from './useShell';

/** How long the popup takes to fade out, in milliseconds. The same as in dossier.css. */
const FADE = 160;

/** The island and the list of sections, beside the page on wide screens. */
const Rail = ({ index, onMove }: { index: number; onMove: (i: number) => void }) => (
  <div className="rail">
    <Island key={index} index={index} words={false} />
    <nav aria-label="Sections">
      <ol>
        {checkpoints.map((checkpoint, i) => (
          <li key={checkpoint.id}>
            <button type="button" aria-current={i === index || undefined} onClick={() => onMove(i)}>
              <span className="no" aria-hidden="true">
                0{i + 1}
              </span>
              {checkpoint.title}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  </div>
);

/** The one popup used by all checkpoints. A native modal <dialog> traps focus and makes the map inert. */
export function Dossier({
  index,
  phone,
  onMove,
  onClosed,
}: {
  index: number;
  phone: boolean;
  onMove: (i: number) => void;
  onClosed: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const timer = useRef(0);
  const [closing, setClosing] = useState(false);

  const checkpoint = checkpoints[index];
  const Section = sections[checkpoint.id];
  const previous = checkpoints[index - 1];
  const next = checkpoints[index + 1];

  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal();
    return () => clearTimeout(timer.current);
  }, []);

  const close = useCallback(() => {
    setClosing(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => dialog.current?.close(), lessMotion() ? 0 : FADE);
  }, []);
  const step = (by: number) => {
    if (checkpoints[index + by]) onMove(index + by);
  };
  const openSection = (id: SectionId) => {
    const target = checkpoints.findIndex((c) => c.id === id);
    if (target >= 0) onMove(target);
  };
  const { log, line } = useShell(index, onMove, close);

  /** A press that starts and ends beside the popup closes it. Selecting text and letting go outside does not. */
  const isOutside = (e: React.PointerEvent | React.MouseEvent) => e.target === dialog.current;
  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as Element).matches('input,textarea,select')) return;
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  };

  const head = (
    <header className="head">
      <h2 id="dossier-title">{checkpoint.title}</h2>
      {checkpoint.intro && <p>{checkpoint.intro}</p>}
    </header>
  );
  return (
    <dialog
      ref={dialog}
      className="dossier"
      data-closing={closing || undefined}
      aria-labelledby="dossier-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClose={onClosed}
      onPointerDown={(e) => {
        pressedOutside.current = isOutside(e);
      }}
      onClick={(e) => {
        if (isOutside(e) && pressedOutside.current) close();
      }}
      onKeyDown={onKeyDown}
    >
      <article className={`paper biome-${ISLANDS[index].biome}`} data-section={checkpoint.id}>
        <div className="bar">
          <span className="no" aria-hidden="true">
            0{index + 1}
          </span>
          <span className="where" aria-hidden="true">
            {profile.displayName}@portfolio:~/{slug(checkpoint.title)}
          </span>
          <button type="button" className="close" onClick={close} aria-label="Close">
            <Glyph name="close" />
          </button>
        </div>

        {!phone && <Rail index={index} onMove={onMove} />}

        <div className="content" tabIndex={0} role="region" aria-label={checkpoint.title}>
          <div className="page" key={index}>
            <Section onOpen={openSection} head={head} />
          </div>
          {log}
          {phone && line}
        </div>

        <footer>
          {previous ? (
            <button type="button" className="prev" onClick={() => step(-1)}>
              <Glyph name="left" />
              <span>
                <span className="sr">Previous: </span>
                {previous.title}
              </span>
            </button>
          ) : (
            <span />
          )}
          {!phone && line}
          {next ? (
            <button type="button" className="next" onClick={() => step(1)}>
              <span>
                <span className="next-word">Next: </span>
                {next.title}
              </span>
              <Glyph name="right" />
            </button>
          ) : (
            <button type="button" className="next" onClick={close}>
              Back to the map
            </button>
          )}
        </footer>

        <p className="sr" aria-live="polite">
          {`Section ${index + 1} of ${checkpoints.length}: ${checkpoint.title}`}
        </p>
      </article>
    </dialog>
  );
}
