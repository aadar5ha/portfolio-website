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
  mail: 'M2.5 4.5h15v11h-15ZM2.5 5l7.5 6 7.5-6',
};

export const Glyph = ({ name }: { name: keyof typeof PATHS }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);
