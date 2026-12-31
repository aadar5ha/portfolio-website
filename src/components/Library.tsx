import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { IconName } from '../../cms/schema';
import { Icon } from './Icon';

/** One thing to look at: its card, and the page it opens. A field left empty is not shown. */
export interface Item {
  id: string;
  kind: string;
  title: string;
  /** The picture on the card. Without one, the card shows a drawing. */
  cover?: string | null;
  drawing: IconName;
  facts?: ReactNode;
  says?: string | null;
  tags: string[];
  /** The words that invite to open it. */
  go: string;
  /** Leads to another website instead of opening here. */
  away?: string | null;
  page: ReactNode;
  links?: ReactNode;
}
const Tags = ({ of }: { of: string[] }) =>
  of.length > 0 && (
    <ul className="tags">
      {of.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );

function Page({
  of: x,
  next,
  onOpen,
  onBack,
}: {
  of: Item;
  next?: Item;
  onOpen: (id: string) => void;
  onBack: () => void;
}) {
  const text = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [parts, setParts] = useState<string[]>([]);
  useLayoutEffect(() => {
    title.current!.closest('.content')!.scrollTop = 0;
    title.current!.focus({ preventScroll: true });
    setParts([...text.current!.querySelectorAll('h4')].map((h) => h.textContent!));
  }, [x.id]);
  const jump = (i: number) => {
    const box = text.current!.closest('.content')!;
    const h = text.current!.querySelectorAll('h4')[i];
    box.scrollTo({
      top: box.scrollTop + h.getBoundingClientRect().top - box.getBoundingClientRect().top - 24,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };
  return (
    <section className="pane article">
      <button type="button" className="link back" onClick={onBack}>
        <span aria-hidden="true">←</span> Show all
      </button>
      <header className="head">
        <p className="chip">{x.kind}</p>
        <h2 id="dossier-title" ref={title} tabIndex={-1}>
          {x.title}
        </h2>
        {x.facts}
      </header>
      <div className="reading">
        <div ref={text}>{x.page}</div>
        {parts.length > 1 && (
          <nav className="toc" aria-label="On this page">
            <p className="soft">On this page</p>
            {parts.map((h, i) => (
              <button key={i} type="button" onClick={() => jump(i)}>
                {h}
              </button>
            ))}
          </nav>
        )}
      </div>
      <Tags of={x.tags} />
      {(x.links || next) && (
        <p className="links">
          {x.links}
          {next && (
            <button type="button" className="link" onClick={() => onOpen(next.id)}>
              See also: {next.title}
            </button>
          )}
        </p>
      )}
    </section>
  );
}

/** Cards first; one opens in the same window. The filter appears once there are two kinds, in the order of `plural`. */
export function Library({
  head,
  items,
  plural,
}: {
  head: ReactNode;
  items: Item[];
  plural: Record<string, string>;
}) {
  const [only, setOnly] = useState('');
  const [open, setOpen] = useState('');
  const list = useRef<HTMLElement>(null);
  const from = useRef({ id: '', top: 0 });
  useLayoutEffect(() => {
    const { id, top } = from.current;
    if (open || !id) return;
    list.current!.closest('.content')!.scrollTop = top;
    list.current!.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus({ preventScroll: true });
  }, [open]);
  const kinds = Object.keys(plural).filter((k) => items.some((x) => x.kind === k));
  const shown = items.filter((x) => !only || x.kind === only);
  const here = shown.filter((x) => !x.away);
  const at = here.findIndex((x) => x.id === open);
  if (at >= 0)
    return (
      <Page
        key={open}
        of={here[at]}
        next={here.length > 1 ? here[(at + 1) % here.length] : undefined}
        onOpen={setOpen}
        onBack={() => setOpen('')}
      />
    );
  return (
    <section className="pane" ref={list}>
      {head}
      {kinds.length > 1 && (
        <div className="filter" role="group" aria-label="Show">
          {['', ...kinds].map((k) => (
            <button key={k} type="button" aria-pressed={only === k} onClick={() => setOnly(k)}>
              {k ? plural[k] : 'All'}{' '}
              <span>{k ? items.filter((x) => x.kind === k).length : items.length}</span>
            </button>
          ))}
        </div>
      )}
      <ul className="cards entries" data-odd={shown.length % 2 === 1 || undefined}>
        {shown.map((x) => (
          <li className="card" key={x.id}>
            {x.cover ? (
              <img className="cover" src={x.cover} alt="" loading="lazy" decoding="async" />
            ) : (
              <div className="cover drawn">
                <Icon name={x.drawing} title={x.title} />
              </div>
            )}
            <div className="card-text">
              <p className="chip">{x.kind}</p>
              <h3>
                {x.away ? (
                  <a href={x.away} target="_blank" rel="noopener noreferrer">
                    {x.title}
                  </a>
                ) : (
                  <button
                    type="button"
                    data-id={x.id}
                    onClick={() => {
                      from.current = { id: x.id, top: list.current!.closest('.content')!.scrollTop };
                      setOpen(x.id);
                    }}
                  >
                    {x.title}
                  </button>
                )}
              </h3>
              {x.facts}
              {x.says && <p>{x.says}</p>}
              <Tags of={x.tags.slice(0, 4)} />
              <p className="go" aria-hidden="true">
                {x.go} {x.away ? '↗' : '→'}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
