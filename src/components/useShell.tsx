import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { SectionId } from '../../cms/schema';
import { checkpoints, profile, slug, welcome } from '../data';
import { distance, scrollBox } from '../scroll';
import { Prompt } from './Prompt';

/** Words that open a section, besides its own name on the map. Add more freely. */
const WORDS: Record<SectionId, string[]> = {
  about: ['about', 'profile', 'education', 'cv', 'resume'],
  services: ['services', 'offers'],
  skills: ['skills'],
  projects: ['projects'],
  experience: ['experience', 'experiences', 'career', 'work'],
  credentials: ['credentials', 'achievements', 'certificates', 'certifications'],
  writeups: ['writeups', 'writeup', 'write-ups', 'write-up', 'ctf', 'notes', 'blog', 'blogs', 'guides'],
  contact: ['contact', 'email', 'hire'],
};
const HELP = [
  ['ls', 'list every section'],
  ['cat about', 'open a section; its name alone works too'],
  ['next, back', 'move along the path'],
  ['whoami', 'who made this'],
  ['clear', 'tidy this window'],
  ['exit', 'go back to the map'],
];
const LINES_KEPT = 8;
const COMMANDS_KEPT = 30;
const LONGEST_COMMAND = 80;

/** `cat about.txt` works like `cat about`. */
const wordOf = (typed: string) => slug(typed.replace(/\.(txt|pdf|docx)$/i, ''));

function findSection(typed: string) {
  const word = wordOf(typed);
  return checkpoints.findIndex((c) => WORDS[c.id].includes(word) || slug(c.title) === word);
}

/** A small, safe command line: it only knows the words above and never runs anything. Returns the line itself and what it printed. */
export function useShell(index: number, onOpen: (i: number) => void, onExit: () => void) {
  const [printed, setPrinted] = useState<{ id: number; command: string; answer: ReactNode }[]>([]);
  const [text, setText] = useState('');
  const count = useRef(0);
  const log = useRef<HTMLDivElement>(null);
  /** What was typed before, and which of it the arrow keys are showing. */
  const history = useRef<string[]>([]);
  const recalled = useRef(0);
  /** `education` and `cv` are further down a page. This one is waiting to be scrolled to. */
  const part = useRef('');

  /** Scrolls to that part. False when the page did not move. */
  const reachPart = () => {
    const box = scrollBox(log.current!);
    const before = box.scrollTop;
    const pane = part.current && box.querySelector(`#pane-${part.current}`);
    part.current = '';
    if (pane) box.scrollTop += distance(pane) - 20;
    return box.scrollTop !== before;
  };
  useEffect(() => {
    setPrinted([]);
    scrollBox(log.current!).scrollTop = 0;
    reachPart();
  }, [index]);
  useEffect(() => {
    if (!printed.length) return;
    const box = scrollBox(log.current!);
    box.scrollTop = box.scrollHeight;
  }, [printed]);

  const run = (typed: string) => {
    const command = typed.trim().slice(0, LONGEST_COMMAND);
    setText('');
    if (!command) return;
    history.current = [...history.current, command].slice(-COMMANDS_KEPT);
    recalled.current = history.current.length;

    const say = (answer: ReactNode) =>
      setPrinted((lines) => [...lines, { id: count.current++, command, answer }].slice(-LINES_KEPT));
    const open = (i: number, word = '') => {
      part.current = wordOf(word).replace('resume', 'cv');
      if (i !== index) onOpen(i);
      else if (!reachPart()) say('You are already here. Scroll up to read it.');
    };

    const [first, ...rest] = command.split(/\s+/);
    const verb = first.toLowerCase();
    const target = rest.join(' ').replace(/^[~./]+|\/+$/g, '');
    switch (verb) {
      case 'clear':
        return setPrinted([]);
      case 'exit':
      case 'quit':
        return onExit();
      case 'next':
        return checkpoints[index + 1] ? onOpen(index + 1) : say('This is the last section.');
      case 'back':
        return checkpoints[index - 1] ? onOpen(index - 1) : say('This is the first section.');
      case 'help':
        return say(
          <dl className="help">
            {HELP.map(([word, meaning]) => (
              <div key={word}>
                <dt>{word}</dt>
                <dd>{meaning}</dd>
              </div>
            ))}
          </dl>,
        );
      case 'whoami':
        return say([profile.fullName, welcome.summary].filter(Boolean).join('. '));
      case 'sudo':
        return say('Permission denied. But giving up is not in the blood, sir.');
    }
    if (verb === 'cd' && !target) return onExit();
    if (verb === 'ls' && !target) {
      return say(
        <span className="names">
          {checkpoints.map((c, i) => (
            <button key={c.id} type="button" className="link" onClick={() => open(i)}>
              {slug(c.title)}
            </button>
          ))}
        </span>,
      );
    }

    const word = ['ls', 'cat', 'cd', 'open'].includes(verb) ? target : command;
    const section = findSection(word);
    if (section >= 0) return open(section, word);
    say(
      <>
        I don’t know “{command}”. Type <b>help</b> to see what works.
      </>,
    );
  };

  /** Arrow up and down bring back what was typed before. */
  const onKeyDown = (e: KeyboardEvent) => {
    const by = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    const past = history.current;
    if (!by || !past.length) return;
    e.preventDefault();
    recalled.current = Math.max(0, Math.min(past.length, recalled.current + by));
    setText(past[recalled.current] ?? '');
  };

  return {
    log: (
      <div className="log" role="log" aria-label="Command output" ref={log}>
        {printed.map(({ id, command, answer }) => (
          <div key={id}>
            <Prompt run={command} />
            <div className="out">{answer}</div>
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
          onKeyDown={onKeyDown}
          placeholder="type help"
          maxLength={LONGEST_COMMAND}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
        />
      </form>
    ),
  };
}
