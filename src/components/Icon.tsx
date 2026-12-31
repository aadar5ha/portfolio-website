import type { IconName } from '../../cms/schema';

/** Small drawings for the Work popup. Colours come from the section: `.a` is its accent, `.b` the terminal green, `.d` dark ink. */
const DRAWN: Record<Exclude<IconName, 'auto'>, React.ReactNode> = {
  bug: (
    <>
      <path d="M14 20 7 16M14 29H5M15 37l-7 5M34 20l7-4M34 29h9M33 37l7 5M19 10l-4-5M29 10l4-5" />
      <path className="a" d="M24 14c7 0 11 6 11 14s-5 15-11 15-11-7-11-15 4-14 11-14Z" />
      <path className="d" d="M17 16c0-5 3-7 7-7s7 2 7 7c-4 2-10 2-14 0Z" />
      <path d="M24 17v26M14 26h20M14 34h20" />
    </>
  ),
  lock: (
    <>
      <path d="M15 21v-6a9 9 0 0 1 18 0v6" />
      <rect className="a" x="9" y="21" width="30" height="22" rx="4" />
      <circle className="d" cx="24" cy="30" r="3.5" />
      <path d="M24 33v5" />
    </>
  ),
  flag: (
    <>
      <path d="M11 5v39M6 44h10" />
      <path className="a" d="M11 8c9-5 14 5 28 0l-6 10 6 10c-14 5-19-5-28 0Z" />
    </>
  ),
  shield: (
    <>
      <path className="a" d="M24 5 40 11v12c0 10-7 17-16 20C15 40 8 33 8 23V11Z" />
      <path className="t" d="m17 24 5 5 10-11" />
    </>
  ),
  terminal: (
    <>
      <rect className="d" x="4" y="9" width="40" height="30" rx="4" />
      <path className="a" d="M4 17v-4a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v4Z" />
      <path className="t" d="m11 23 6 5-6 5M21 33h9" />
    </>
  ),
  code: (
    <>
      <path className="a" d="M9 6h22l8 8v28H9Z" />
      <path className="d" d="M31 6v8h8Z" />
      <path d="m19 21-5 6 5 6M29 21l5 6-5 6" />
    </>
  ),
  network: (
    <>
      <path d="M24 15v9M24 24 11 33M24 24l13 9" />
      <rect className="a" x="17" y="5" width="14" height="11" rx="2" />
      <rect className="b" x="4" y="32" width="14" height="11" rx="2" />
      <rect className="b" x="30" y="32" width="14" height="11" rx="2" />
    </>
  ),
  search: (
    <>
      <circle className="a" cx="20" cy="20" r="13" />
      <path d="M14 20a6 6 0 0 1 6-6" />
      <path className="w" d="m30 30 12 12" />
    </>
  ),
  tools: (
    <>
      <path
        className="a"
        d="M30 6a11 11 0 0 0-10 14L6 34a5 5 0 0 0 8 8l14-14A11 11 0 0 0 42 14l-7 6-6-1-1-6Z"
      />
      <circle className="d" cx="11" cy="37" r="1.6" />
    </>
  ),
  book: (
    <>
      <path className="a" d="M24 12C18 7 10 7 5 9v29c5-2 13-2 19 3 6-5 14-5 19-3V9c-5-2-13-2-19 3Z" />
      <path d="M24 12v29M11 17c3-.6 5 0 7 1M11 25c3-.6 5 0 7 1M30 18c2-1 4-1.6 7-1M30 26c2-1 4-1.6 7-1" />
    </>
  ),
  medal: (
    <>
      <path className="d" d="M14 4h8l5 13h-8ZM34 4h-8l-5 13h8Z" />
      <circle className="a" cx="24" cy="30" r="13" />
      <path
        className="b"
        d="m24 22 2.500 5.200 5.700.700-4.200 3.900 1.100 5.600-5.100-2.800-5.100 2.800 1.100-5.600-4.200-3.900 5.700-.700Z"
      />
    </>
  ),
  certificate: (
    <>
      <rect className="a" x="5" y="7" width="38" height="27" rx="3" />
      <path d="M12 15h24M12 21h13" />
      <path className="d" d="M29 33v11l4.500-3 4.500 3V33Z" />
      <circle className="b" cx="33.500" cy="29" r="6.500" />
    </>
  ),
  cap: (
    <>
      <path className="d" d="M12 22v11c6 6 18 6 24 0V22Z" />
      <path className="a" d="M24 9 45 19 24 29 3 19Z" />
      <path className="t" d="M41 21v13" />
    </>
  ),
  pencil: (
    <>
      <path className="a" d="M31 7l10 10-24 24-12 3 3-12Z" />
      <path className="d" d="M31 7l10 10 2-2a4 4 0 0 0 0-5.500L38.500 5a4 4 0 0 0-5.500 0Z" />
      <path d="M8 32l8 8M27 11l10 10" />
    </>
  ),
  briefcase: (
    <>
      <path d="M17 14V9h14v5" />
      <rect className="a" x="5" y="14" width="38" height="28" rx="4" />
      <path d="M5 26h38" />
      <rect className="d" x="20" y="22.5" width="8" height="7" rx="1.5" />
    </>
  ),
};
/** "Chosen for you": the first words that fit the title decide. */
const GUESS: [RegExp, Exclude<IconName, 'auto'>][] = [
  [/\bbug|bounty/i, 'bug'],
  [/\bctf\b|capture the flag|player/i, 'flag'],
  [/linux|bash|shell|system admin/i, 'terminal'],
  [/network/i, 'network'],
  [/soc\b|defen[cs]e|blue team|protect/i, 'shield'],
  [/penetration|pentest|security|cyber|hack|red team/i, 'lock'],
  [/program|develop|software|web|coding|code/i, 'code'],
  [/problem|support|repair|technical|engineer/i, 'tools'],
  [/research|analy|osint|forensic|audit/i, 'search'],
  [/teach|train|student|writ|mentor/i, 'book'],
];
export const Icon = ({ name, title }: { name?: IconName; title: string }) => (
  <svg className="icon" viewBox="0 0 48 48" width="72" height="72" aria-hidden="true">
    {DRAWN[name && name !== 'auto' ? name : (GUESS.find(([words]) => words.test(title))?.[1] ?? 'briefcase')]}
  </svg>
);
