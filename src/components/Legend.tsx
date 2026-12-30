import { useEffect, useState } from 'react';
import type { MapApi } from '../hooks/useScrollMap';

const items: [string, React.ReactNode][] = [
  ['Pathway', <path className="dash" d="M1 9C9 3 17 15 31 7" />],
  ['Road', <><path className="road-case" d="M1 9H31" /><path className="road" d="M1 9H31" /></>],
  ['Trail', <path className="trail" d="M1 11C10 5 20 13 31 7" />],
  ['River', <path className="river" d="M1 7C10 15 20 3 31 10" />],
  ['Woodland', <><use href="#conifer" transform="translate(10 17) scale(.75)" /><use href="#broadleaf" transform="translate(22 17) scale(.8)" /></>],
  ['Settlement', <><use href="#house" transform="translate(10 14)" /><use href="#house" transform="translate(22 16)" /></>],
  ['Viewpoint', <g className="viewpoint" transform="translate(16 10)"><path d="M0-8L8 5H-8Z" /><circle r="1.500" cy="1" /></g>],
];
export const Legend = () => (
  <ul className="legend" aria-label="Map legend">{items.map(([name, art]) => <li key={name}><svg viewBox="0 0 32 18" width="32" height="18" aria-hidden="true">{art}</svg>{name}</li>)}</ul>
);

/** One grid square is ten leagues in this fictional sea; the bar rescales with the zoom. */
export function ScaleBar({ api }: { api: MapApi }) {
  const [k, set] = useState(1);
  useEffect(() => api.subscribe((v) => set(Math.round(v.k * 50) / 50)), [api]);
  const days = k < 0.7 ? 2 : k < 1.4 ? 1 : 0.5;
  const label = `${days * 10} leagues`;
  return (
    <div className="scale" role="img" aria-label={`Scale: this bar is ${label}`}>
      <span className="bar" style={{ width: days * 100 * k }}><i /><i /><i /><i /></span><span>{label}</span>
    </div>
  );
}
