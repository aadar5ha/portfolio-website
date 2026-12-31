import type { ReactNode } from 'react';
import type { SectionId } from '../../cms/schema';
import { words } from '../components/Markdown';
import { checkpoints, projects } from '../data';

/** `head` is the section's title and opens the first pane. `onOpen` moves to another section. */
export interface SectionProps {
  head: ReactNode;
  onOpen: (id: SectionId) => void;
}

/** A field the owner may leave empty. An empty field is not shown. */
export type Maybe<T = string> = T | null;

/* ---- small parts ---- */

/** A link to another website, in a new tab. */
export const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a className="link" href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

/** One line of a fact list. */
export const Row = ({ label, children }: { label: ReactNode; children: ReactNode }) => (
  <div>
    <dt>{label}</dt>
    <dd>{children}</dd>
  </div>
);

/** Says so plainly when a section has nothing yet, and points to one that has. */
export function Empty({ head, onOpen, children }: SectionProps & { children: ReactNode }) {
  const filled: SectionId = projects.length ? 'projects' : 'about';
  const target = checkpoints.find((checkpoint) => checkpoint.id === filled);
  return (
    <section className="pane">
      {head}
      <div className="key empty">
        <p>{children}</p>
        {target && (
          <p className="links">
            <button type="button" className="link" onClick={() => onOpen(filled)}>
              See {target.title}
            </button>
          </p>
        )}
      </div>
    </section>
  );
}

/* ---- words ---- */

/** The parts that are filled in, with commas between them. */
export const joined = (...parts: Maybe<string>[]) => parts.filter(Boolean).join(', ') || null;

/** "2026-05" as "May 2026". The middle of the month, so no time zone can move it to another one. */
export const month = (value: Maybe) =>
  value &&
  new Date(`${value}-15T12:00:00Z`).toLocaleDateString('en', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** "2024 – 2028", or whichever of the two there is. */
export function span(from: Maybe<string | number>, to: Maybe<string | number>) {
  if (from && to) return `${from} – ${to}`;
  return from || to ? String(from ?? to) : null;
}

/** How a longer text begins, cut between two words. */
export function beginning(text: Maybe) {
  const plain = text ? words(text) : '';
  return plain.length > 140 ? `${plain.slice(0, 140).replace(/\s+\S*$/, '')}…` : plain;
}

/** The website a link leads to: "tryhackme.com". */
export const hostOf = (link: string) => new URL(link).hostname.replace(/^www\./, '');
