import { useCallback, useEffect, useRef, useState } from 'react';
import { checkpoints, profile } from '../data';
import { ISLANDS } from '../map/geography';
import { Island } from '../map/Island';
import { sections } from './sections';
import { slug, useShell } from './useShell';

const FADE = 160;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path d={back ? 'M16 10H4M9 5l-5 5 5 5' : 'M4 10h12M11 5l5 5-5 5'} />
  </svg>
);
interface Props {
  index: number;
  phone: boolean;
  onMove: (i: number) => void;
  onClosed: () => void;
}

/** The one popup used by all checkpoints. A native modal <dialog> traps focus and makes the map inert. */
export function Dossier({ index, phone, onMove, onClosed }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const timer = useRef(0);
  const [closing, setClosing] = useState(false);
  const c = checkpoints[index];
  const Section = sections[c.id];
  const prev = checkpoints[index - 1];
  const next = checkpoints[index + 1];

  useEffect(() => {
    const d = dialog.current!;
    if (!d.open) d.showModal();
    return () => clearTimeout(timer.current);
  }, []);
  const close = useCallback(() => {
    setClosing(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => dialog.current?.close(), still() ? 0 : FADE);
  }, []);
  const go = (d: number) => {
    if (checkpoints[index + d]) onMove(index + d);
  };
  const { log, line } = useShell(index, onMove, close);
  const outside = (e: React.PointerEvent | React.MouseEvent) => e.target === dialog.current;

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
        pressedOutside.current = outside(e);
      }}
      onClick={(e) => {
        if (outside(e) && pressedOutside.current) close();
      }}
      onKeyDown={(e) => {
        if ((e.target as Element).matches('input,textarea,select')) return;
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
    >
      <article className={`paper biome-${ISLANDS[index].biome}`} data-section={c.id}>
        <div className="bar">
          <span className="no" aria-hidden="true">
            0{index + 1}
          </span>
          <span className="where" aria-hidden="true">
            {profile.displayName}@portfolio:~/{slug(c.title)}
          </span>
          <button type="button" className="close" onClick={close} aria-label="Close">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>
        {!phone && (
          <div className="rail">
            <Island key={index} index={index} words={false} />
            <nav aria-label="Sections">
              <ol>
                {checkpoints.map((p, i) => (
                  <li key={p.id}>
                    <button type="button" aria-current={i === index || undefined} onClick={() => onMove(i)}>
                      <span className="no" aria-hidden="true">
                        0{i + 1}
                      </span>
                      {p.title}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
        )}
        <div className="content" tabIndex={0} role="region" aria-label={c.title}>
          <div className="page" key={index}>
            <Section
              onOpen={(id) => {
                const i = checkpoints.findIndex((p) => p.id === id);
                if (i >= 0) onMove(i);
              }}
              head={
                <header className="head">
                  <h2 id="dossier-title">{c.title}</h2>
                  {c.intro && <p>{c.intro}</p>}
                </header>
              }
            />
          </div>
          {log}
          {phone && line}
        </div>
        <footer>
          {prev ? (
            <button type="button" className="prev" onClick={() => go(-1)}>
              <Arrow back />
              <span>
                <span className="sr">Previous: </span>
                {prev.title}
              </span>
            </button>
          ) : (
            <span />
          )}
          {!phone && line}
          {next ? (
            <button type="button" className="next" onClick={() => go(1)}>
              <span>
                <span className="next-word">Next: </span>
                {next.title}
              </span>
              <Arrow />
            </button>
          ) : (
            <button type="button" className="next" onClick={close}>
              Back to the map
            </button>
          )}
        </footer>
        <p className="sr" aria-live="polite">{`Section ${index + 1} of ${checkpoints.length}: ${c.title}`}</p>
      </article>
    </dialog>
  );
}
