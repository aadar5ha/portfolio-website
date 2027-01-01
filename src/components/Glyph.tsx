/** Line drawings for buttons, on a grid of 20 by 20. Their size and colour come from the button they stand in. */
const PATHS = {
  left: 'M16 10H4M9 5l-5 5 5 5',
  right: 'M4 10h12M11 5l5 5-5 5',
  up: 'M10 16V4M5 9l5-5 5 5',
  down: 'M10 4v12M5 11l5 5 5-5',
  top: 'M5 3.5h10M10 17V7M6 11l4-4 4 4',
  outside: 'M6 14 14 6M7 6h7v7',
  download: 'M10 3v10M5.5 8.5 10 13l4.5-4.5M4 17h12',
  close: 'M5 5l10 10M15 5L5 15',
  plus: 'M10 4v12M4 10h12',
  minus: 'M4 10h12',
  menu: 'M3 6h14M3 10h14M3 14h9',
  sun: 'M10 6.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2ZM10 2v1.4M10 16.6V18M2 10h1.4M16.6 10H18M4.3 4.3l1 1M14.7 14.7l1 1M15.7 4.3l-1 1M5.3 14.7l-1 1',
  moon: 'M16.8 11.9A7.2 7.2 0 1 1 8.1 3.2a5.8 5.8 0 0 0 8.7 8.7Z',
  mail: 'M2.5 4.5h15v11h-15ZM2.5 5l7.5 6 7.5-6',
};

export const Glyph = ({ name }: { name: keyof typeof PATHS }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);
