import { useEffect, useRef, useState } from 'react';
import { brief, checkpoints, cv, profile } from '../data';
import { useHere } from '../hooks/useHere';
import { useTheme } from '../hooks/useTheme';
import { Glyph } from './Glyph';

const CONTACT = checkpoints.findIndex((c) => c.id === 'contact');

interface Props {
  /** The island on screen. */
  here: number;
  onSelect: (i: number) => void;
}
const isHere = (i: number, here: number) => (i === here ? 'location' : undefined);

/** The islands by name, without Contact: the envelope stands for that one. */
const Links = ({ here, onSelect }: Props) => (
  <nav className="quick" aria-label="Sections">
    {checkpoints.map(
      ({ id, title }, i) =>
        i !== CONTACT && (
          <button
            key={id}
            type="button"
            aria-current={isHere(i, here)}
            title={title}
            onClick={() => onSelect(i)}
          >
            {brief(title)}
          </button>
        ),
    )}
  </nav>
);

/** Lists every island where the links do not fit. A press beside it or Escape closes it. */
function Menu({ here, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPress = (e: PointerEvent) => {
      if (!box.current!.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current!.focus();
    };
    addEventListener('pointerdown', onPress);
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('pointerdown', onPress);
      removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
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
        <Glyph name="menu" />
      </button>
      <nav id="map-index" className="index-panel" aria-label="All sections" hidden={!open}>
        <ol>
          {checkpoints.map(({ id, title }, i) => (
            <li key={id}>
              <button
                type="button"
                aria-current={isHere(i, here)}
                onClick={() => {
                  setOpen(false);
                  onSelect(i);
                }}
              >
                <span className="no" aria-hidden="true">
                  0{i + 1}
                </span>
                {title}
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}

function ThemeButton() {
  const { theme, toggle } = useTheme();
  const label = `Switch to ${theme === 'light' ? 'dark' : 'light'} theme`;
  return (
    <button type="button" className="tool" aria-label={label} title={label} onClick={toggle}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="7" />
        <path className="half" d="M10 3a7 7 0 0 1 0 14Z" />
      </svg>
    </button>
  );
}

export function Header({ onSelect }: { onSelect: (i: number) => void }) {
  const here = useHere();
  return (
    <header className="masthead">
      <h1>{profile.displayName}</h1>
      <Links here={here} onSelect={onSelect} />
      <div className="tools">
        {CONTACT >= 0 && (
          <button
            type="button"
            className="tool mail"
            aria-current={isHere(CONTACT, here)}
            aria-label={checkpoints[CONTACT].title}
            title={checkpoints[CONTACT].title}
            onClick={() => onSelect(CONTACT)}
          >
            <Glyph name="mail" />
          </button>
        )}
        <ThemeButton />
        <Menu here={here} onSelect={onSelect} />
        {cv && (
          <a className="cv" {...cv} aria-label="Download CV" title="Download CV">
            CV
            <Glyph name="download" />
          </a>
        )}
      </div>
    </header>
  );
}
