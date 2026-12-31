import { useEffect, useRef, useState } from 'react';
import { brief, checkpoints, cv, profile } from '../data';
import { useHere } from '../hooks/useHere';
import { useTheme } from '../hooks/useTheme';

const CONTACT = checkpoints.findIndex((c) => c.id === 'contact');

/** The bar lists the islands and marks the one on screen; the envelope stands for Contact. Where they do not fit, the menu lists them all instead. */
export function Header({ onSelect }: { onSelect: (i: number) => void }) {
  const here = useHere();
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const other = theme === 'light' ? 'dark' : 'light';
  useEffect(() => {
    if (!open) return;
    const off = new AbortController();
    const on = { signal: off.signal };
    addEventListener(
      'pointerdown',
      (e) => {
        if (!box.current!.contains(e.target as Node)) setOpen(false);
      },
      on,
    );
    addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') {
          setOpen(false);
          button.current!.focus();
        }
      },
      on,
    );
    return () => off.abort();
  }, [open]);
  return (
    <header className="masthead">
      <h1>{profile.displayName}</h1>
      <nav className="quick" aria-label="Sections">
        {checkpoints.map(
          (c, i) =>
            i !== CONTACT && (
              <button
                key={c.id}
                type="button"
                aria-current={i === here ? 'location' : undefined}
                title={c.title}
                onClick={() => onSelect(i)}
              >
                {brief(c.title)}
              </button>
            ),
        )}
      </nav>
      <div className="tools">
        {CONTACT >= 0 && (
          <button
            type="button"
            className="tool mail"
            aria-current={here === CONTACT ? 'location' : undefined}
            aria-label={checkpoints[CONTACT].title}
            title={checkpoints[CONTACT].title}
            onClick={() => onSelect(CONTACT)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M2.5 4.5h15v11h-15ZM2.5 5l7.5 6 7.5-6" />
            </svg>
          </button>
        )}
        <button
          type="button"
          className="tool"
          aria-label={`Switch to ${other} theme`}
          title={`Switch to ${other} theme`}
          onClick={toggle}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="7" />
            <path className="half" d="M10 3a7 7 0 0 1 0 14Z" />
          </svg>
        </button>
        <div className="index" ref={box}>
          <button
            ref={button}
            type="button"
            className="tool"
            aria-label="Menu"
            title="Menu"
            aria-expanded={open}
            aria-controls="map-index"
            onClick={() => setOpen(!open)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 6h14M3 10h14M3 14h9" />
            </svg>
          </button>
          <nav id="map-index" className="index-panel" aria-label="All sections" hidden={!open}>
            <ol>
              {checkpoints.map((c, i) => (
                <li key={c.id}>
                  <button
                    type="button"
                    aria-current={i === here ? 'location' : undefined}
                    onClick={() => {
                      setOpen(false);
                      onSelect(i);
                    }}
                  >
                    <span className="no" aria-hidden="true">
                      0{i + 1}
                    </span>
                    {c.title}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>
        {cv && (
          <a className="cv" {...cv} aria-label="Download CV" title="Download CV">
            CV
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M10 3v10M5.5 8.5 10 13l4.5-4.5M4 17h12" />
            </svg>
          </a>
        )}
      </div>
    </header>
  );
}
