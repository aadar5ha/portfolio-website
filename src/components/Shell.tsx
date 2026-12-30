import { useEffect, useRef, useState } from 'react';
import type { SectionId } from '../../cms/schema';
import { checkpoints, profile, welcome } from '../data';
import { Prompt } from './Prompt';

/** Words that open a section, besides its own name on the map. Add more freely. */
const WORDS: Record<SectionId, string[]> = {
  about: ['about', 'profile', 'education'], services: ['experience', 'career', 'work'], projects: ['projects', 'skills'],
  credentials: ['credentials', 'achievements', 'certificates'], documents: ['documents', 'documentation', 'docs', 'cv', 'resume'], contact: ['contact', 'email', 'hire'],
};
export const slug = (title: string) => title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
const find = (word: string) => { const w = slug(word.replace(/\.txt$/, '')); return checkpoints.findIndex((c) => WORDS[c.id].includes(w) || slug(c.title) === w); };
/** The buttons under the command line. Sections hidden in the dashboard leave the list by themselves. */
const QUICK = ['help', 'ls', 'about', 'experience', 'skills', 'projects', 'contact'].filter((w) => w === 'help' || w === 'ls' || find(w) >= 0);
const HELP = [['ls', 'list every section'], ['cat about', 'open a section; its name alone works too'], ['next, back', 'move along the path'], ['whoami', 'who made this'], ['clear', 'tidy this window'], ['exit', 'go back to the map']];

interface Props { index: number; onOpen: (i: number) => void; onExit: () => void }
/** A small, safe command line: it only knows the words above and never runs anything. */
export function Shell({ index, onOpen, onExit }: Props) {
  const [lines, setLines] = useState<{ id: number; run: string; out: React.ReactNode }[]>([]), [text, setText] = useState('');
  const count = useRef(0), past = useRef<string[]>([]), at = useRef(0), end = useRef<HTMLDivElement>(null);
  /** `skills` and `education` are the second half of a page. On narrow screens that half is further down, so the page scrolls to it. */
  const part = useRef('');
  const reach = () => { const box = end.current!.closest('.content')!, from = box.scrollTop, pane = box.querySelector(`#pane-${part.current || 'none'}`); part.current = ''; if (pane) box.scrollTop += pane.getBoundingClientRect().top - box.getBoundingClientRect().top - 20; return box.scrollTop !== from; };
  useEffect(() => { setLines([]); end.current!.closest('.content')!.scrollTop = 0; reach(); }, [index]);
  useEffect(() => { if (lines.length) { const box = end.current!.closest('.content')!; box.scrollTop = box.scrollHeight; } }, [lines]);

  const run = (typed: string) => {
    const line = typed.trim().slice(0, 80); setText('');
    if (!line) return;
    past.current = [...past.current.slice(-29), line]; at.current = past.current.length;
    const [first, ...rest] = line.split(/\s+/), verb = first.toLowerCase(), target = rest.join(' ').replace(/^[~./]+|\/+$/g, '');
    const say = (out: React.ReactNode) => setLines((l) => [...l.slice(-7), { id: count.current++, run: line, out }]);
    const open = (i: number, word = '') => { part.current = slug(word); if (i !== index) onOpen(i); else if (!reach()) say('You are already here. Scroll up to read it.'); };
    if (verb === 'clear') return setLines([]);
    if (verb === 'exit' || verb === 'quit' || (verb === 'cd' && !target)) return onExit();
    if (verb === 'next' || verb === 'back') { const n = index + (verb === 'next' ? 1 : -1); return checkpoints[n] ? onOpen(n) : say(verb === 'next' ? 'This is the last section.' : 'This is the first section.'); }
    if (verb === 'help') return say(<dl className="help">{HELP.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>);
    if (verb === 'ls' && !target) return say(<span className="names">{checkpoints.map((c, i) => <button key={c.id} type="button" className="link" onClick={() => open(i)}>{slug(c.title)}</button>)}</span>);
    if (verb === 'whoami') return say([profile.fullName, welcome.summary].filter(Boolean).join('. '));
    if (verb === 'sudo') return say('Permission denied. But giving up is not in the blood, sir.');
    const word = ['ls', 'cat', 'cd', 'open'].includes(verb) ? target : line, i = find(word);
    return i >= 0 ? open(i, word) : say(<>I don’t know “{line}”. Type <b>help</b> to see what works.</>);
  };
  const recall = (e: React.KeyboardEvent, d: number) => { const p = past.current; if (!p.length) return; e.preventDefault(); at.current = Math.max(0, Math.min(p.length, at.current + d)); setText(p[at.current] ?? ''); };

  return <>
    <div className="log" role="log" aria-label="Command output" ref={end}>{lines.map((l) => <div key={l.id}><Prompt run={l.run} /><div className="out">{l.out}</div></div>)}</div>
    <div className="shell">
      <form onSubmit={(e) => { e.preventDefault(); run(text); }}>
        <label htmlFor="command"><span className="sr">Command</span><Prompt /></label><span className="cursor" aria-hidden="true" />
        <input id="command" value={text} onChange={(e) => setText(e.target.value)} placeholder="type a command" maxLength={80} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="go"
          onKeyDown={(e) => { if (e.key === 'ArrowUp') recall(e, -1); if (e.key === 'ArrowDown') recall(e, 1); }} />
      </form>
      <div className="quick-run" role="group" aria-label="Quick commands">{QUICK.map((w) => <button key={w} type="button" onClick={() => run(w)}>{w}</button>)}</div>
    </div>
  </>;
}
