import { useEffect, useId, useRef, type ReactNode } from 'react';

/** Asks before anything that removes work. Escape and the first button both mean "no". */
export function Confirm({
  title,
  children,
  yes,
  danger,
  onYes,
  onNo,
}: {
  title: string;
  children: ReactNode;
  yes: string;
  danger?: boolean;
  onYes: () => void;
  onNo: () => void;
}) {
  const box = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    box.current!.showModal();
  }, []);
  return (
    <dialog
      ref={box}
      className="confirm"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onNo();
      }}
    >
      <h2 id={id}>{title}</h2>
      <div className="stack">{children}</div>
      <div className="actions">
        <button type="button" className="plain" onClick={onNo}>
          Cancel
        </button>
        <button type="button" className={danger ? 'danger' : 'main'} onClick={onYes}>
          {yes}
        </button>
      </div>
    </dialog>
  );
}
export const Arrows = ({
  name,
  first,
  last,
  onMove,
}: {
  name: string;
  first: boolean;
  last: boolean;
  onMove: (d: -1 | 1) => void;
}) => (
  <span className="arrows">
    <button
      type="button"
      className="icon"
      disabled={first}
      onClick={() => onMove(-1)}
      aria-label={`Move ${name} up`}
    >
      <svg viewBox="0 0 20 20">
        <path d="M5 12l5-5 5 5" />
      </svg>
    </button>
    <button
      type="button"
      className="icon"
      disabled={last}
      onClick={() => onMove(1)}
      aria-label={`Move ${name} down`}
    >
      <svg viewBox="0 0 20 20">
        <path d="M5 8l5 5 5-5" />
      </svg>
    </button>
  </span>
);
export const Switch = ({
  on,
  label,
  onChange,
}: {
  on: boolean;
  label: string;
  onChange: (v: boolean) => void;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    className="switch"
    onClick={() => onChange(!on)}
  >
    <i />
  </button>
);

/** The list with entry `i` and the one `d` places further on swapped. */
export const moved = <T,>(l: T[], i: number, d: number): T[] => {
  const o = [...l];
  [o[i], o[i + d]] = [o[i + d], o[i]];
  return o;
};
