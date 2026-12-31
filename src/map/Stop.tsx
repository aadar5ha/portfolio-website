import { useState } from 'react';
import { Glyph } from '../components/Glyph';
import { checkpoints, slug } from '../data';
import { ISLANDS } from './geography';
import { frameOf, Island } from './Island';
import type { Place } from './layout';

/** One island on the map with its name and network details. Both open its popup; only the name can be reached with the keyboard. */
export function Stop({
  index,
  place,
  drawn,
  open,
  onSelect,
}: {
  index: number;
  place: Place;
  /** False for a moment at the start: the islands on the first screen are drawn before the others. */
  drawn: boolean;
  /** Its popup is open. */
  open: boolean;
  onSelect: (i: number) => void;
}) {
  /** The outline is only made once somebody points at the island. */
  const [touched, setTouched] = useState(false);
  const { title, role } = checkpoints[index];
  const { x, y, s, label } = place;
  const frame = frameOf(index);
  const details = [
    ['Host', `${slug(title)}.local`],
    ['IP', `192.0.2.${index + 1}`],
    ['Type', role],
    ['Status', 'Online'],
  ] as const;

  return (
    <li
      className={`stop biome-${ISLANDS[index].biome}`}
      data-open={open || undefined}
      onPointerEnter={() => setTouched(true)}
    >
      <div
        className="land"
        style={{
          left: x + frame.x * s,
          top: y + frame.y * s,
          width: frame.w * s,
          height: frame.h * s,
        }}
        onClick={() => onSelect(index)}
      >
        {drawn && <Island index={index} outlined={touched || open} />}
      </div>
      <button
        type="button"
        id={`checkpoint-${index + 1}`}
        className="label"
        aria-haspopup="dialog"
        style={{ left: label[0], top: label[1] }}
        onClick={() => onSelect(index)}
      >
        <span className="name">
          <span className="no" aria-hidden="true">
            0{index + 1} /
          </span>
          <b>{title}</b>
        </span>
        <span className="node" aria-hidden="true">
          {details.map(
            ([name, value]) =>
              value && (
                <span key={name} className={name.toLowerCase()}>
                  <span>{name}</span>
                  <span>{value}</span>
                </span>
              ),
          )}
        </span>
        <span className="open" aria-hidden="true">
          Open
          <Glyph name="right" />
        </span>
      </button>
    </li>
  );
}
