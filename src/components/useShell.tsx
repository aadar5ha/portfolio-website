import { useEffect, useRef, useState } from 'react';
import type { SectionId } from '../../cms/schema';
import { checkpoints, profile, welcome } from '../data';
import { Prompt } from './Prompt';

/** Words that open a section, besides its own name on the map. Add more freely. */
const WORDS: Record<SectionId, string[]> = {
  about: ['about', 'profile', 'education', 'cv', 'resume'],
  projects: ['projects'],
  services: ['services', 'offers'],
  skills: ['skills'],
  experience: ['experience', 'experiences', 'career', 'work'],
  credentials: ['credentials', 'achievements', 'certificates', 'certifications'],
  writeups: ['writeups', 'writeup', 'write-ups', 'write-up', 'ctf', 'notes', 'blog', 'blogs', 'guides'],
  contact: ['contact', 'email', 'hire'],
};
export const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
const FILE = /\.(txt|pdf|docx)$/i;
const find = (word: string) => {
  const w = slug(word.replace(FILE, ''));
  return checkpoints.findIndex((c) => WORDS[c.id].includes(w) || slug(c.title) === w);
};
const HELP = [
  ['ls', 'list every section'],
  ['cat about', 'open a section; its name alone works too'],
  ['next, back', 'move along the path'],
  ['whoami', 'who made this'],
  ['clear', 'tidy this window'],
  ['exit', 'go back to the map'],
];

/** A small, safe command line: it only knows the words above and never runs anything. Returns the line itself and what it printed. */
export function useShell(index: number, onOpen: (i: number) => void, onExit: () => void) {
  const [lines, setLines] = useState<{ id: number; run: string; out: React.ReactNode }[]>([]);
  const [text, setText] = useState('');
  const count = useRef(0);
  const past = useRef<string[]>([]);
  const at = useRef(0);
  const end = useRef<HTMLDivElement>(null);
  /** `education` and `cv` are further down a page. The page scrolls to them. */
  const part = useRef('');
  const reach = () => {
    const box = end.current!.closest('.content')!;
    const from = box.scrollTop;
    const pane = box.querySelector(`#pane-${part.current || 'none'}`);
    part.current = '';
    if (pane) box.scrollTop += pane.getBoundingClientRect().top - box.getBoundingClientRect().top - 20;
    return box.scrollTop !== from;
  };
  useEffect(() => {
    setLines([]);
    end.current!.closest('.content')!.scrollTop = 0;
    reach();
  }, [index]);
  useEffect(() => {
    if (lines.length) {
      const box = end.current!.closest('.content')!;
      box.scrollTop = box.scrollHeight;
    }
  }, [lines]);

  const run = (typed: string) => {
    const line = typed.trim().slice(0, 80);
    setText('');
    if (!line) return;
    past.current = [...past.current.slice(-29), line];
    at.current = past.current.length;
    const [first, ...rest] = line.split(/\s+/);
    const verb = first.toLowerCase();
    const target = rest.join(' ').replace(/^[~./]+|\/+$/g, '');
    const say = (out: React.ReactNode) =>
      setLines((l) => [...l.slice(-7), { id: count.current++, run: line, out }]);
    const open = (i: number, word = '') => {
      part.current = slug(word.replace(FILE, '')).replace('resume', 'cv');
      if (i !== index) onOpen(i);
      else if (!reach()) say('You are already here. Scroll up to read it.');
    };
    if (verb === 'clear') return setLines([]);
    if (verb === 'exit' || verb === 'quit' || (verb === 'cd' && !target)) return onExit();
    if (verb === 'next' || verb === 'back') {
      const n = index + (verb === 'next' ? 1 : -1);
      return checkpoints[n]
        ? onOpen(n)
        : say(verb === 'next' ? 'This is the last section.' : 'This is the first section.');
    }
    if (verb === 'help')
      return say(
        <dl className="help">
          {HELP.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>,
      );
    if (verb === 'ls' && !target)
      return say(
        <span className="names">
          {checkpoints.map((c, i) => (
            <button key={c.id} type="button" className="link" onClick={() => open(i)}>
              {slug(c.title)}
            </button>
          ))}
        </span>,
      );
    if (verb === 'whoami') return say([profile.fullName, welcome.summary].filter(Boolean).join('. '));
    if (verb === 'sudo') return say('Permission denied. But giving up is not in the blood, sir.');
    const word = ['ls', 'cat', 'cd', 'open'].includes(verb) ? target : line;
    const i = find(word);
    return i >= 0
      ? open(i, word)
      : say(
          <>
            I don’t know “{line}”. Type <b>help</b> to see what works.
          </>,
        );
  };
  const recall = (e: React.KeyboardEvent, d: number) => {
    const p = past.current;
    if (!p.length) return;
    e.preventDefault();
    at.current = Math.max(0, Math.min(p.length, at.current + d));
    setText(p[at.current] ?? '');
  };

  return {
    log: (
      <div className="log" role="log" aria-label="Command output" ref={end}>
        {lines.map((l) => (
          <div key={l.id}>
            <Prompt run={l.run} />
            <div className="out">{l.out}</div>
          </div>
        ))}
      </div>
    ),
    line: (
      <form
        className="shell"
        onSubmit={(e) => {
          e.preventDefault();
          run(text);
        }}
      >
        <label htmlFor="command">
          <span className="sr">Command</span>
          <Prompt />
        </label>
        <input
          id="command"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="type help"
          maxLength={80}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') recall(e, -1);
            if (e.key === 'ArrowDown') recall(e, 1);
          }}
        />
      </form>
    ),
  };
}
