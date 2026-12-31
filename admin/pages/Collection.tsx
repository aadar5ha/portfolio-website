import { useEffect, useRef, useState } from 'react';
import { clean } from '../../cms/content';
import { COLLECTIONS, SKILL_STATUS, type Collection, type CollectionKey, type Skill } from '../../cms/schema';
import { useStore } from '../store';
import { Form } from '../fields';
import { Arrows, Confirm, Switch } from '../ui';
import { type Obj, go, list, Head } from './shared';

function Rows({ col, items }: { col: Collection; items: Obj[] }) {
  const { content, edit, issues, state } = useStore();
  const [drop, setDrop] = useState<Obj | null>(null);
  const all = list(content, col.key);
  const at = (id: string) => all.findIndex((e) => e.id === id);
  const name = (e: Obj) => String(e[col.title] || `Untitled ${col.one}`);
  /** Moves past the neighbour on screen, which may not be the neighbour in the full list. */
  const move = (i: number, d: number) =>
    edit((c) => {
      const l = list(c, col.key);
      const a = l.findIndex((e) => e.id === items[i].id);
      const b = l.findIndex((e) => e.id === items[i + d].id);
      const [x] = l.splice(a, 1);
      l.splice(b, 0, x);
    });
  return (
    <>
      <ul className="rows">
        {items.map((e, i) => {
          const bad = issues.some((p) => p.page === col.key && p.id === e.id);
          const was = list(state.published, col.key).find((x) => x.id === e.id);
          const changed = JSON.stringify(was) !== JSON.stringify(e);
          return (
            <li key={e.id} className={e.visible ? '' : 'off'}>
              <a className="open" href={`#/${col.key}/${e.id}`}>
                <b>{name(e)}</b>
                <span className="soft">
                  {[
                    !e.visible && 'Hidden',
                    e.featured && 'Featured',
                    col.key !== 'skills' &&
                      (col.key === 'career'
                        ? e.kind === 'none'
                          ? ''
                          : String(e.kind)
                        : String(e.status ?? e.issuer ?? (col.key === 'writeups' ? e.kind : '') ?? '')),
                    col.key === 'skills' && String(e.category ?? ''),
                    !was ? 'New' : changed && 'Edited',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                {bad && <span className="says bad">Needs attention</span>}
              </a>
              <span className="actions">
                {col.key === 'skills' && (
                  <select
                    aria-label={`Group for ${name(e)}`}
                    value={String(e.status)}
                    onChange={(v) =>
                      edit((c) => {
                        c.skills[at(e.id)].status = v.target.value as Skill['status'];
                      })
                    }
                  >
                    {SKILL_STATUS.map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                )}
                <Switch
                  on={e.visible}
                  label={`Show ${name(e)} on the website`}
                  onChange={(v) =>
                    edit((c) => {
                      list(c, col.key)[at(e.id)].visible = v;
                    })
                  }
                />
                <Arrows name={name(e)} first={!i} last={i === items.length - 1} onMove={(d) => move(i, d)} />
                <button
                  type="button"
                  className="icon"
                  aria-label={`Duplicate ${name(e)}`}
                  title="Duplicate"
                  onClick={() =>
                    edit((c) => {
                      const l = list(c, col.key);
                      const k = at(e.id);
                      const copy = structuredClone(l[k]);
                      copy.id = crypto.randomUUID().slice(0, 8);
                      copy[col.title] = `${name(e)} (copy)`;
                      copy.visible = false;
                      l.splice(k + 1, 0, copy);
                    })
                  }
                >
                  <svg viewBox="0 0 20 20">
                    <path d="M7 7h9v9H7ZM13 7V4H4v9h3" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="icon"
                  aria-label={`Delete ${name(e)}`}
                  title="Delete"
                  onClick={() => setDrop(e)}
                >
                  <svg viewBox="0 0 20 20">
                    <path d="M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10" />
                  </svg>
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      {drop && (
        <Confirm
          title={`Delete “${name(drop)}”?`}
          yes="Delete"
          danger
          onNo={() => setDrop(null)}
          onYes={() => {
            edit((c) => {
              list(c, col.key).splice(at(drop.id), 1);
              if (col.key === 'projects')
                c.skills.forEach((s) => {
                  s.projects = s.projects.filter((p) => p !== drop.id);
                });
            });
            setDrop(null);
          }}
        >
          <p>
            It leaves your draft now, and the website the next time you publish. To keep it for later, hide it
            instead.
          </p>
        </Confirm>
      )}
    </>
  );
}
function List({ col }: { col: Collection }) {
  const { content } = useStore();
  const all = list(content, col.key);
  const add = (
    <a className="main" href={`#/${col.key}/new`}>
      New {col.one}
    </a>
  );
  if (!all.length)
    return (
      <div className="empty">
        <p>Nothing here yet.</p>
        {add}
      </div>
    );
  return (
    <>
      {add}
      {col.key === 'skills' ? (
        SKILL_STATUS.map(([k, l]) => {
          const items = all.filter((e) => e.status === k);
          return (
            <section key={k}>
              <h2>{l}</h2>
              {items.length ? <Rows col={col} items={items} /> : <p className="soft">None yet.</p>}
            </section>
          );
        })
      ) : (
        <Rows col={col} items={all} />
      )}
    </>
  );
}
export function CollectionPage({ k, id }: { k: CollectionKey; id?: string }) {
  const { content, edit } = useStore();
  const col = COLLECTIONS[k];
  const made = useRef(false);
  const i = list(content, k).findIndex((e) => e.id === id);
  const [drop, setDrop] = useState(false);
  useEffect(() => {
    if (id !== 'new') {
      made.current = false;
      return;
    }
    if (made.current) return;
    made.current = true;
    const fresh = crypto.randomUUID().slice(0, 8);
    edit((c) => {
      const all = clean({ ...c, [k]: [...c[k], { ...col.blank, id: fresh }] });
      (c as unknown as Record<string, unknown>)[k] = all[k];
    });
    location.replace(`#/${k}/${fresh}`);
  }, [id, k, col, edit]);
  if (id === 'new') return null;
  if (id && i >= 0) {
    const e = list(content, k)[i];
    return (
      <>
        <p>
          <a href={`#/${k}`}>← All {col.label.toLowerCase()}</a>
        </p>
        <Head title={String(e[col.title] || `New ${col.one}`)} />
        <Form
          key={id}
          fields={col.fields}
          value={e}
          onChange={(f, v) =>
            edit((c) => {
              list(c, k)[i][f] = v;
            })
          }
        />
        <div className="actions end">
          <button type="button" className="plain" onClick={() => setDrop(true)}>
            Delete this {col.one}
          </button>
        </div>
        {drop && (
          <Confirm
            title={`Delete this ${col.one}?`}
            yes="Delete"
            danger
            onNo={() => setDrop(false)}
            onYes={() => {
              setDrop(false);
              edit((c) => {
                list(c, k).splice(i, 1);
                if (k === 'projects')
                  c.skills.forEach((s) => {
                    s.projects = s.projects.filter((p) => p !== id);
                  });
              });
              go(k);
            }}
          >
            <p>It leaves your draft now, and the website the next time you publish.</p>
          </Confirm>
        )}
      </>
    );
  }
  return (
    <>
      <Head title={col.label}>{col.intro}</Head>
      <List col={col} />
    </>
  );
}
