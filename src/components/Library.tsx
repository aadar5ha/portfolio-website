import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { IconName } from '../../cms/schema';
import { distance, lessMotion, scrollBox } from '../scroll';
import { Icon } from './Icon';
import { Tags } from './Tags';

/** One thing to look at: its card, and the page it opens. A field left empty is not shown. */
export interface LibraryItem {
  id: string;
  kind: string;
  title: string;
  /** The picture on the card. Without one, the card shows `drawing`. */
  cover?: string | null;
  drawing: IconName;
  /** The small line under the title. */
  facts?: ReactNode;
  says?: string | null;
  tags: string[];
  /** The words that invite to open it. */
  invitation: string;
  /** Leads to another website instead of opening here. */
  elsewhere?: string | null;
  page: ReactNode;
  links?: ReactNode;
}

const TAGS_ON_CARD = 4;

/* ---- the cards ---- */

function Card({ item, onOpen }: { item: LibraryItem; onOpen: () => void }) {
  const { id, title, cover, elsewhere } = item;
  return (
    <li className="card">
      {cover ? (
        <img className="cover" src={cover} alt="" loading="lazy" decoding="async" />
      ) : (
        <div className="cover drawn">
          <Icon name={item.drawing} title={title} />
        </div>
      )}
      <div className="card-text">
        <p className="chip">{item.kind}</p>
        <h3>
          {elsewhere ? (
            <a href={elsewhere} target="_blank" rel="noopener noreferrer">
              {title}
            </a>
          ) : (
            <button type="button" data-id={id} onClick={onOpen}>
              {title}
            </button>
          )}
        </h3>
        {item.facts}
        {item.says && <p>{item.says}</p>}
        {item.tags.length > 0 && <Tags of={item.tags.slice(0, TAGS_ON_CARD)} />}
        <p className="go" aria-hidden="true">
          {item.invitation} {elsewhere ? '↗' : '→'}
        </p>
      </div>
    </li>
  );
}

/** One button for each kind there is, with how many there are. */
function Filter({
  items,
  filters,
  chosen,
  onChoose,
}: {
  items: LibraryItem[];
  filters: Record<string, string>;
  chosen: string;
  onChoose: (kind: string) => void;
}) {
  const count = (kind: string) => items.filter((item) => item.kind === kind).length;
  const kinds = Object.keys(filters).filter((kind) => count(kind) > 0);
  if (kinds.length < 2) return null;

  const choices = [
    { kind: '', label: 'All', total: items.length },
    ...kinds.map((kind) => ({ kind, label: filters[kind], total: count(kind) })),
  ];
  return (
    <div className="filter" role="group" aria-label="Show">
      {choices.map(({ kind, label, total }) => (
        <button key={kind} type="button" aria-pressed={chosen === kind} onClick={() => onChoose(kind)}>
          {label} <span>{total}</span>
        </button>
      ))}
    </div>
  );
}

/* ---- one item, opened ---- */

function Page({
  item,
  next,
  onOpen,
  onBack,
}: {
  item: LibraryItem;
  next?: LibraryItem;
  onOpen: (id: string) => void;
  onBack: () => void;
}) {
  const text = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [headings, setHeadings] = useState<HTMLElement[]>([]);

  useLayoutEffect(() => {
    scrollBox(title.current!).scrollTop = 0;
    title.current!.focus({ preventScroll: true });
    setHeadings([...text.current!.querySelectorAll('h4')]);
  }, []);

  const jumpTo = (heading: HTMLElement) =>
    scrollBox(heading).scrollBy({
      top: distance(heading) - 24,
      behavior: lessMotion() ? 'auto' : 'smooth',
    });

  return (
    <section className="pane article">
      <button type="button" className="link back" onClick={onBack}>
        <span aria-hidden="true">←</span> Show all
      </button>
      <header className="head">
        <p className="chip">{item.kind}</p>
        <h2 id="dossier-title" ref={title} tabIndex={-1}>
          {item.title}
        </h2>
        {item.facts}
      </header>
      <div className="reading">
        <div ref={text}>{item.page}</div>
        {headings.length > 1 && (
          <nav className="toc" aria-label="On this page">
            <p className="soft">On this page</p>
            {headings.map((heading, i) => (
              <button key={i} type="button" onClick={() => jumpTo(heading)}>
                {heading.textContent}
              </button>
            ))}
          </nav>
        )}
      </div>
      {item.tags.length > 0 && <Tags of={item.tags} />}
      {(item.links || next) && (
        <p className="links">
          {item.links}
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

/* ---- both together ---- */

/** Cards first; one opens in the same popup. `filters` names each kind in the plural, in the order of the buttons. */
export function Library({
  head,
  items,
  filters,
}: {
  head: ReactNode;
  items: LibraryItem[];
  filters: Record<string, string>;
}) {
  const [kind, setKind] = useState('');
  const [openId, setOpenId] = useState('');
  const cards = useRef<HTMLElement>(null);
  /** The card a visitor came from, and how far they had scrolled. */
  const cameFrom = useRef({ id: '', top: 0 });

  useLayoutEffect(() => {
    const { id, top } = cameFrom.current;
    if (openId || !id) return;
    scrollBox(cards.current!).scrollTop = top;
    cards.current!.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus({ preventScroll: true });
  }, [openId]);

  const shown = items.filter((item) => !kind || item.kind === kind);
  const readable = shown.filter((item) => !item.elsewhere);
  const at = readable.findIndex((item) => item.id === openId);

  if (at >= 0) {
    return (
      <Page
        key={openId}
        item={readable[at]}
        next={readable.length > 1 ? readable[(at + 1) % readable.length] : undefined}
        onOpen={setOpenId}
        onBack={() => setOpenId('')}
      />
    );
  }

  const open = (id: string) => {
    cameFrom.current = { id, top: scrollBox(cards.current!).scrollTop };
    setOpenId(id);
  };
  return (
    <section className="pane" ref={cards}>
      {head}
      <Filter items={items} filters={filters} chosen={kind} onChoose={setKind} />
      <ul className="cards entries" data-odd={shown.length % 2 === 1 || undefined}>
        {shown.map((item) => (
          <Card key={item.id} item={item} onOpen={() => open(item.id)} />
        ))}
      </ul>
    </section>
  );
}
