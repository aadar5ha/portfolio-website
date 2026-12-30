import type { Sky } from '../hooks/useSky';
import type { Place } from '../map/geography';

/** The sun by day, the moon by night, hanging over the compass. A press swaps them. */
export const SkyToggle = ({ sky, onToggle, place: p }: { sky: Sky; onToggle: () => void; place: Place }) => {
  const label = sky === 'night' ? 'Switch to day' : 'Switch to night';
  return (
    <button type="button" className="sky-toggle" style={{ left: p.x, top: p.y, width: 116 * p.s, height: 116 * p.s }} aria-label={label} title={label} onClick={onToggle}>
      <svg viewBox="-90 -90 180 180" aria-hidden="true">{sky === 'night'
        ? <><circle className="halo" r="86" /><circle className="halo" r="65" /><circle className="moon" r="46" /><path className="moon-mark" d="M-20-14a9 8 0 1 1 1 1ZM8 6a13 11 0 1 1 1 1ZM-18 20a6 5 0 1 1 1 1ZM18-20a5 5 0 1 1 1 1Z" /></>
        : <><defs><radialGradient id="sun-disc" cx=".36" cy=".32" r=".8"><stop offset="0" stopColor="#fff6c9" /><stop offset=".45" stopColor="#ffd45c" /><stop offset="1" stopColor="#ff9440" /></radialGradient>
          <radialGradient id="sun-glow"><stop offset=".45" stopColor="#ffd98a" stopOpacity=".85" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient></defs>
          <circle r="104" fill="url(#sun-glow)" />
          <g className="rays">{Array.from({ length: 16 }, (_, i) => <path key={i} className={i % 2 ? 'ray short' : 'ray'} d={i % 2 ? 'M0-58V-64' : 'M0-58V-74'} transform={`rotate(${i * 22.5})`} />)}</g>
          <circle r="46" fill="url(#sun-disc)" /><path className="shine" d="M-31-14A34 34 0 0 1-12-32" /></>}</svg>
      {/* a note in the map's own hand, so it is clear the sun and moon can be pressed */}
      <span className="cue" aria-hidden="true"><span>switch<br /> to {sky === 'night' ? 'day' : 'night'}</span><svg className="cue-arrow" viewBox="0 0 44 26"><path d="M2 21C15 25 30 20 39 7M30 8.500l9.500-2.500 1 10" /></svg></span>
    </button>
  );
};
