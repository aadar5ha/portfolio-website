import { useEffect, useRef, useState } from 'react';
import { changes, clean, filesIn, problems, publicContent, type Change } from '../cms/content';
import {
  CHECKPOINT,
  COLLECTIONS,
  CONTACT,
  CV,
  FOOTER,
  ISLAND_NAMES,
  LINK,
  LOOK,
  PROFILE,
  SECTION_NAMES,
  SKILL_STATUS,
  WELCOME,
  type Collection,
  type CollectionKey,
  type Content,
  type SectionId,
  type Skill,
} from '../cms/schema';
import { api, ApiError, fileUrl, isImage, size, when, type Deployment } from './api';
import { useStore } from './store';
import { Arrows, Confirm, Form, moved, Switch } from './ui';

type Obj = Record<string, unknown> & { id: string; visible: boolean };
const go = (path: string) => {
  location.hash = `/${path}`;
};
const list = (c: Content, k: CollectionKey) => c[k] as unknown as Obj[];
const Head = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <div className="head">
    <h1 tabIndex={-1}>{title}</h1>
    {children && <p>{children}</p>}
  </div>
);

/* ---------------------------------------------------------------- overview */
const STATUS: Record<Deployment['state'], [tone: string, title: string, text: string]> = {
  none: ['idle', 'Not published from here yet', 'The website shows the content it was built with.'],
  live: ['good', 'Published and live', 'The website is showing your latest published content.'],
  pending: [
    'wait',
    'Deployment pending',
    'Published to GitHub. Cloudflare is building the website, usually for one to three minutes.',
  ],
  failed: ['bad', 'Deployment failed', 'Visitors still see the previous version.'],
  unknown: ['bad', 'Not confirmed', ''],
};
function Status({ d }: { d: Deployment }) {
  const [tone, title, text] = STATUS[d.state];
  return (
    <div className={`status ${tone}`} role="status">
      <i aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        <p>
          {text} {d.detail}
        </p>
      </div>
    </div>
  );
}
export function Overview() {
  const { state, content, dirty, pending } = useStore();
  const n = (k: CollectionKey) => list(content, k).length;
  const counts: [CollectionKey, string][] = [
    ['projects', 'Projects'],
    ['services', 'Services'],
    ['skills', 'Skills'],
    ['education', 'Education'],
    ['achievements', 'Credentials'],
    ['writeups', 'Write-ups'],
  ];
  return (
    <>
      <Head title="Overview" />
      <Status d={state.deployment} />
      <dl className="facts">
        <div>
          <dt>Last published</dt>
          <dd>{state.publishedAt ? when(state.publishedAt) : 'Not yet'}</dd>
        </div>
        <div>
          <dt>Draft saved</dt>
          <dd>{state.saved ? when(state.saved.at) : 'No draft yet'}</dd>
        </div>
        <div>
          <dt>Waiting to publish</dt>
          <dd>
            <a href="#/publish">{pending.length === 1 ? '1 change' : `${pending.length} changes`}</a>
            {dirty && ', plus unsaved edits'}
          </dd>
        </div>
      </dl>
      <ul className="counts">
        {counts.map(([k, l]) => (
          <li key={k}>
            <a href={`#/${k}`}>
              <b>{n(k)}</b>
              {l}
            </a>
          </li>
        ))}
      </ul>
      <section>
        <h2>Add something</h2>
        <div className="actions">
          {(
            ['projects', 'services', 'career', 'skills', 'education', 'achievements', 'writeups'] as const
          ).map((k) => (
            <a key={k} className="plain" href={`#/${k}/new`}>
              New {COLLECTIONS[k].one}
            </a>
          ))}
          <a className="plain" href="#/cv">
            {content.cv ? 'Replace CV' : 'Upload CV'}
          </a>
        </div>
      </section>
      <section>
        <h2>The website now</h2>
        <p className="soft">What visitors see at this moment.</p>
        <div className="shot-frame">
          <iframe src="/" title="The live website" tabIndex={-1} loading="lazy" />
        </div>
        <p>
          <a href="/" target="_blank" rel="noopener">
            Open the website
          </a>
        </p>
      </section>
    </>
  );
}

/* ---------------------------------------------------------------- single forms */
export function ProfilePage() {
  const { content, edit } = useStore();
  return (
    <>
      <Head title="Profile">
        Leave anything you do not want to share empty. Empty fields never appear on the website.
      </Head>
      <Form
        fields={PROFILE}
        value={content.profile}
        onChange={(k, v) =>
          edit((c) => {
            Object.assign(c.profile, { [k]: v });
          })
        }
      />
    </>
  );
}
/** What is happening with the CV, in the order it happens. */
export function CvPage() {
  const { state, content, edit } = useStore();
  const live = state.published.cv;
  const now = content.cv;
  const [tone, title, text] =
    now && now === live
      ? [
          'good',
          'Your CV is published',
          'Visitors find the CV button at the top of the website, and a link in About me.',
        ]
      : now
        ? [
            'wait',
            live ? 'The new CV is not published yet' : 'Not published yet',
            `Choose Save draft, then Publish Changes. ${live ? 'Until then visitors get the old one.' : 'Then the CV button appears at the top of the website.'}`,
          ]
        : live
          ? [
              'wait',
              'The CV is still on the website',
              'It leaves the website after Save draft and Publish Changes.',
            ]
          : ['idle', 'No CV yet', 'The website shows no CV button until you publish one.'];
  return (
    <>
      <Head title="CV / Resume">Upload your CV here and visitors can download it.</Head>
      <div className={`status ${tone}`} role="status">
        <i aria-hidden="true" />
        <div>
          <strong>{title}</strong>
          <p>{text}</p>
        </div>
      </div>
      <Form
        fields={CV}
        value={{ cv: now }}
        onChange={(_, v) =>
          edit((c) => {
            c.cv = v as string | null;
          })
        }
      />
      <section>
        <h2>Before you upload</h2>
        <ul className="points">
          <li>
            Take out your home address, phone number, birth date and ID numbers. Anyone can download this
            file.
          </li>
          <li>
            The code of your website is public on GitHub and keeps old versions, so a CV you replace can still
            be found there.
          </li>
          <li>PDF is best. It looks the same on every phone and computer.</li>
          <li>One page is enough for a student.</li>
        </ul>
      </section>
    </>
  );
}
export function ContactPage() {
  const { content, edit } = useStore();
  const links = content.contact.links;
  const [drop, setDrop] = useState<number | null>(null);
  return (
    <>
      <Head title="Contact and social links">Only what you enter here is published.</Head>
      <Form
        fields={CONTACT}
        value={content.contact}
        onChange={(k, v) =>
          edit((c) => {
            Object.assign(c.contact, { [k]: v });
          })
        }
      />
      <section>
        <h2>Links</h2>
        {!links.length && (
          <p className="soft">No links yet. Add GitHub, LinkedIn, a personal website or anything else.</p>
        )}
        {links.map((l, i) => (
          <div className="card" key={l.id}>
            <Form
              fields={LINK}
              value={l}
              onChange={(k, v) =>
                edit((c) => {
                  Object.assign(c.contact.links[i], { [k]: v });
                })
              }
            />
            <div className="actions">
              <Arrows
                name={l.label || 'link'}
                first={!i}
                last={i === links.length - 1}
                onMove={(d) =>
                  edit((c) => {
                    c.contact.links = moved(c.contact.links, i, d);
                  })
                }
              />
              <button type="button" className="plain" onClick={() => setDrop(i)}>
                Delete
              </button>
            </div>
          </div>
        ))}
        {links.length < 20 && (
          <button
            type="button"
            className="plain"
            onClick={() =>
              edit((c) => {
                c.contact.links.push({ id: crypto.randomUUID().slice(0, 8), label: '', url: null });
              })
            }
          >
            Add a link
          </button>
        )}
      </section>
      {drop !== null && (
        <Confirm
          title="Delete this link?"
          yes="Delete"
          danger
          onNo={() => setDrop(null)}
          onYes={() => {
            edit((c) => {
              c.contact.links.splice(drop, 1);
            });
            setDrop(null);
          }}
        >
          <p>{links[drop].label || 'This link'} will leave your draft.</p>
        </Confirm>
      )}
    </>
  );
}
export function MapPage() {
  const { content, edit } = useStore();
  const points = content.map.checkpoints;
  let island = -1;
  return (
    <>
      <Head title="Map navigation">
        The path visits the visible checkpoints from top to bottom. Hidden ones leave the map, and the path
        becomes shorter.
      </Head>
      <section>
        <h2>Welcome text</h2>
        <p className="soft">Shown above the first island.</p>
        <Form
          fields={WELCOME}
          value={content.map.welcome}
          onChange={(k, v) =>
            edit((c) => {
              Object.assign(c.map.welcome, { [k]: v });
            })
          }
        />
      </section>
      <section>
        <h2>Checkpoints</h2>
        {points.map((p, i) => {
          if (p.visible) island++;
          return (
            <div className={`card${p.visible ? '' : ' off'}`} key={p.id}>
              <div className="card-top">
                <strong>{p.visible ? `${island + 1}. ${ISLAND_NAMES[island]}` : 'Hidden'}</strong>
                <span className="actions">
                  <Switch
                    on={p.visible}
                    label={`Show ${p.title} on the map`}
                    onChange={(v) =>
                      edit((c) => {
                        c.map.checkpoints[i].visible = v;
                      })
                    }
                  />
                  <Arrows
                    name={p.title}
                    first={!i}
                    last={i === points.length - 1}
                    onMove={(d) =>
                      edit((c) => {
                        c.map.checkpoints = moved(c.map.checkpoints, i, d);
                      })
                    }
                  />
                </span>
              </div>
              <div className="field">
                <label htmlFor={`sec${i}`}>Content in this popup</label>
                <select
                  id={`sec${i}`}
                  value={p.id}
                  onChange={(e) =>
                    edit((c) => {
                      const to = c.map.checkpoints.findIndex((x) => x.id === e.target.value);
                      const l = c.map.checkpoints;
                      [l[i], l[to]] = [l[to], l[i]];
                    })
                  }
                >
                  {(Object.keys(SECTION_NAMES) as SectionId[]).map((s) => (
                    <option key={s} value={s}>
                      {SECTION_NAMES[s]}
                    </option>
                  ))}
                </select>
                <p className="help">Choosing another section swaps the two checkpoints.</p>
              </div>
              <Form
                fields={CHECKPOINT}
                value={p}
                onChange={(k, v) =>
                  edit((c) => {
                    Object.assign(c.map.checkpoints[i], { [k]: v });
                  })
                }
              />
            </div>
          );
        })}
      </section>
    </>
  );
}

/* ---------------------------------------------------------------- lists of entries */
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

/* ---------------------------------------------------------------- preview */
export function PreviewPage() {
  const { dirty, save, busy, state } = useStore();
  const [phone, setPhone] = useState(false);
  return (
    <>
      <Head title="Preview website">The real website with your saved draft. Only you can see this.</Head>
      <div className="actions">
        {dirty && (
          <button type="button" className="main" disabled={busy} onClick={() => void save()}>
            Save draft to preview your edits
          </button>
        )}
        <div className="pick" role="group" aria-label="Screen size">
          <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}>
            Computer
          </button>
          <button type="button" aria-pressed={phone} onClick={() => setPhone(true)}>
            Phone
          </button>
        </div>
        <a className="plain" href="/admin/preview" target="_blank" rel="noopener">
          Open in a new tab
        </a>
      </div>
      <div className={`preview${phone ? ' phone' : ''}`}>
        <iframe key={state.saved?.version ?? 0} src="/admin/preview" title="Draft preview" />
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- publish */
const PAGE = (p: string) =>
  ({ profile: 'Profile', contact: 'Contact', map: 'Map', settings: 'Settings', cv: 'CV / Resume' })[p] ??
  COLLECTIONS[p as CollectionKey]?.label ??
  p;
const Changes = ({ list: l }: { list: Change[] }) => (
  <ul className="changes">
    {l.map((c, i) => (
      <li key={i}>
        <span className={`mark ${c.kind}`}>{c.kind}</span>
        <a href={`#/${c.page}`}>{PAGE(c.page)}</a>
        <span>{c.what}</span>
      </li>
    ))}
  </ul>
);
export function PublishPage() {
  const s = useStore();
  const { state, dirty, pending, busy, content } = s;
  const [ask, setAsk] = useState<'publish' | 'replace' | 'revert' | 'github' | null>(null);
  const [step, setStep] = useState('');
  const [conflict, setConflict] = useState('');
  const bad = problems(content);
  const before = publicContent(state.published);
  const after = publicContent(state.draft);
  const was = filesIn(before);
  const now = filesIn(after);
  const appear = now.filter((f) => !was.includes(f));
  const leave = was.filter((f) => !now.includes(f));
  const name = (id: string) => state.files.find((f) => f.id === id)?.name ?? id;
  const visible = changes(before, after).length;
  const publish = async (replace: boolean) => {
    setAsk(null);
    setConflict('');
    try {
      for (const [i, f] of now.entries()) {
        if (!state.files.some((x) => x.id === f)) continue;
        setStep(`Sending file ${i + 1} of ${now.length} to GitHub…`);
        await api('POST', `publish/file/${f}`);
      }
      setStep('Saving the new version on GitHub…');
      const r = await api<{ unchanged: boolean }>('POST', 'publish', {
        version: state.saved?.version,
        replace,
      });
      await s.reload();
      s.tell({
        kind: 'good',
        text: r.unchanged
          ? 'The website already had this content.'
          : 'Published to GitHub. Waiting for Cloudflare to put it online.',
      });
    } catch (e) {
      const x = e as ApiError;
      if (x.code === 'conflict') setConflict(x.message);
      else {
        s.tell({ kind: 'bad', text: x.message });
        if (x.code === 'stale') void 0;
      }
    } finally {
      setStep('');
    }
  };
  return (
    <>
      <Head title="Publish changes">Saving keeps a private draft. Publishing puts it on the website.</Head>
      <Status d={state.deployment} />
      {dirty && (
        <div className="note warn">
          <p>You have unsaved edits. Save them first, or they will not be part of this.</p>
          <button type="button" className="main" disabled={busy} onClick={() => void s.save()}>
            Save draft
          </button>
        </div>
      )}
      {conflict && (
        <div className="note warn" role="alert">
          <p>{conflict} Choose which version to keep.</p>
          <div className="actions">
            <button type="button" className="plain" onClick={() => setAsk('github')}>
              Load GitHub’s version into my draft
            </button>
            <button type="button" className="danger" onClick={() => setAsk('replace')}>
              Publish my draft over it
            </button>
          </div>
        </div>
      )}
      {bad.length > 0 && (
        <section>
          <h2>To fix first</h2>
          <ul className="changes">
            {bad.map((p, i) => (
              <li key={i}>
                <a href={`#/${p.page}${p.id ? `/${p.id}` : ''}`}>{p.where}</a>
                <span>{p.message}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2>
          {pending.length
            ? `${pending.length} ${pending.length === 1 ? 'change' : 'changes'} in your draft`
            : 'No changes to publish'}
        </h2>
        <Changes list={pending} />
        {appear.length > 0 && (
          <div className="note">
            <p>
              <b>These files will become public.</b> Anyone will be able to open them, and a public GitHub
              repository keeps old copies even after you remove a file.
            </p>
            <ul>
              {appear.map((f) => (
                <li key={f}>
                  <a href={fileUrl(`uploads/${f}`)} target="_blank" rel="noopener">
                    {name(f)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        {leave.length > 0 && (
          <div className="note">
            <p>These files will leave the website: {leave.map(name).join(', ')}</p>
          </div>
        )}
      </section>
      <div className="actions">
        {pending.length > 0 && (
          <>
            <button
              type="button"
              className="main"
              disabled={busy || dirty || !!bad.length || !!step || !state.saved}
              onClick={() => setAsk('publish')}
            >
              Publish…
            </button>
            <a className="plain" href="#/preview">
              Preview first
            </a>
            <button
              type="button"
              className="plain"
              disabled={busy || !!step}
              onClick={() => setAsk('revert')}
            >
              Discard draft…
            </button>
          </>
        )}
      </div>
      {step && (
        <p role="status" className="soft">
          {step}
        </p>
      )}
      {ask === 'publish' && (
        <Confirm
          title="Publish to your website?"
          yes="Publish"
          onNo={() => setAsk(null)}
          onYes={() => void publish(false)}
        >
          <p>
            {visible
              ? `${visible} ${visible === 1 ? 'change' : 'changes'} will become public${appear.length ? `, including ${appear.length === 1 ? '1 file' : `${appear.length} files`}` : ''}.`
              : 'Only hidden entries changed, so visitors will see no difference.'}
          </p>
        </Confirm>
      )}
      {ask === 'replace' && (
        <Confirm
          title="Replace the version on GitHub?"
          yes="Replace it"
          danger
          onNo={() => setAsk(null)}
          onYes={() => void publish(true)}
        >
          <p>
            The edits made on GitHub will no longer show on the website. GitHub keeps them in the repository’s
            history.
          </p>
        </Confirm>
      )}
      {ask === 'revert' && (
        <Confirm
          title="Discard your draft?"
          yes="Discard"
          danger
          onNo={() => setAsk(null)}
          onYes={() => {
            setAsk(null);
            void s.revert('published');
          }}
        >
          <p>
            Your draft goes back to the last published version. You can still find it under Settings → Earlier
            saves.
          </p>
        </Confirm>
      )}
      {ask === 'github' && (
        <Confirm
          title="Load GitHub’s version?"
          yes="Load it"
          danger
          onNo={() => setAsk(null)}
          onYes={() => {
            setAsk(null);
            setConflict('');
            void s.revert('github');
          }}
        >
          <p>
            It replaces your draft. Hidden entries are not stored on GitHub, so they will leave the draft. You
            can still find your draft under Settings → Earlier saves.
          </p>
        </Confirm>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- settings */
interface Backup {
  portfolio: 1;
  at: string;
  content: Content;
  files: { id: string; name: string; data: string }[];
}
const download = (name: string, text: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
const asBase64 = (b: Blob) =>
  new Promise<string>((done, no) => {
    const r = new FileReader();
    r.onload = () => done(String(r.result).split(',')[1] ?? '');
    r.onerror = no;
    r.readAsDataURL(b);
  });
export function SettingsPage() {
  const s = useStore();
  const { state, content, edit, tell } = s;
  const [saves, setSaves] = useState<{ id: number; at: number; note: string }[]>([]);
  const [busy, setBusy] = useState('');
  const [ask, setAsk] = useState<(() => void) | null>(null);
  const [everywhere, setEverywhere] = useState(false);
  useEffect(() => {
    api<typeof saves>('GET', 'saves')
      .then(setSaves)
      .catch(() => {});
  }, [state.saved?.version]);
  const used = filesIn([content, state.draft, state.published]);
  const backup = async () => {
    setBusy('Collecting your files…');
    try {
      const files: Backup['files'] = [];
      for (const f of state.files) {
        const r = await fetch(fileUrl(`uploads/${f.id}`));
        if (!r.ok) throw new Error(`${f.name} could not be read.`);
        files.push({ id: f.id, name: f.name, data: await asBase64(await r.blob()) });
      }
      download(
        `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify({
          portfolio: 1,
          at: new Date().toISOString(),
          content: state.draft,
          files,
        } satisfies Backup),
      );
      tell({
        kind: 'good',
        text: 'Backup downloaded. Keep it somewhere private: it includes hidden entries.',
      });
    } catch (e) {
      tell({ kind: 'bad', text: `No backup was made. ${(e as Error).message}` });
    }
    setBusy('');
  };
  const restore = async (file?: File) => {
    if (!file) return;
    setBusy('Restoring…');
    try {
      const b = JSON.parse(await file.text()) as Backup;
      if (b.portfolio !== 1 || !b.content) throw new Error('This is not a backup from this dashboard.');
      let text = JSON.stringify(b.content);
      for (const f of b.files) {
        if (state.files.some((x) => x.id === f.id)) continue;
        const bytes = Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0));
        const made = await api<{ id: string; name: string; type: string; size: number; at: number }>(
          'POST',
          'files',
          new Blob([bytes]),
          { 'x-filename': encodeURIComponent(f.name) },
        );
        s.addFile(made);
        text = text.replaceAll(`uploads/${f.id}`, `uploads/${made.id}`);
      }
      s.replaceAll(clean(JSON.parse(text)));
      tell({ kind: 'good', text: 'Backup loaded. Look it over, then save the draft.' });
    } catch (e) {
      tell({
        kind: 'bad',
        text: e instanceof SyntaxError ? 'This file could not be read.' : (e as Error).message,
      });
    }
    setBusy('');
  };
  return (
    <>
      <Head title="Settings" />
      <section>
        <h2>Light or dark website</h2>
        <Form
          fields={LOOK}
          value={content.look}
          onChange={(k, v) =>
            edit((c) => {
              Object.assign(c.look, { [k]: v });
            })
          }
        />
      </section>
      <section>
        <h2>Footer</h2>
        <Form
          fields={FOOTER}
          value={content.footer}
          onChange={(k, v) =>
            edit((c) => {
              Object.assign(c.footer, { [k]: v });
            })
          }
        />
      </section>
      <section>
        <h2>Backup</h2>
        <p>One file with your saved draft, hidden entries and every uploaded file. Make one now and then.</p>
        <div className="actions">
          <button type="button" className="plain" disabled={!!busy} onClick={() => void backup()}>
            Download a backup
          </button>
          <label className="upload plain">
            <input
              type="file"
              accept="application/json,.json"
              disabled={!!busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                setAsk(() => () => void restore(f));
              }}
            />
            Restore a backup…
          </label>
        </div>
        {busy && (
          <p role="status" className="soft">
            {busy}
          </p>
        )}
      </section>
      <section>
        <h2>Earlier saves</h2>
        <p>
          The last 30 drafts. Opening one replaces what is on screen; nothing is saved until you choose Save
          draft.
        </p>
        {saves.length ? (
          <ul className="rows short">
            {saves.map((v) => (
              <li key={v.id}>
                <span>
                  {when(v.at)} <span className="soft">{v.note}</span>
                </span>
                <button
                  type="button"
                  className="plain"
                  onClick={() =>
                    setAsk(() => () => {
                      api<Content>('GET', `saves/${v.id}`)
                        .then((c) => {
                          s.replaceAll(clean(c));
                          tell({ kind: 'good', text: 'Loaded. Save the draft to keep it.' });
                        })
                        .catch((e: Error) => tell({ kind: 'bad', text: e.message }));
                    })
                  }
                >
                  Open
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="soft">No saves yet.</p>
        )}
      </section>
      <section>
        <h2>Uploaded files</h2>
        {state.files.length ? (
          <ul className="rows short">
            {state.files.map((f) => (
              <li key={f.id}>
                <a href={fileUrl(`uploads/${f.id}`)} target="_blank" rel="noopener">
                  {isImage(f.id) && <img src={fileUrl(`uploads/${f.id}`)} alt="" loading="lazy" />}
                  {f.name}
                </a>
                <span className="actions">
                  <span className="soft">
                    {size(f.size)} · {used.includes(f.id) ? 'in use' : 'not used'}
                  </span>
                  {!used.includes(f.id) && (
                    <button
                      type="button"
                      className="plain"
                      onClick={() => {
                        api('DELETE', `files/${f.id}`)
                          .then(() => s.dropFile(f.id))
                          .catch((e: Error) => tell({ kind: 'bad', text: e.message }));
                      }}
                    >
                      Delete
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="soft">Nothing uploaded yet.</p>
        )}
      </section>
      <section>
        <h2>Access</h2>
        <p>
          Signed in as {state.user} until {when(state.expires)}. Publishing to {state.repo}.
        </p>
        <button type="button" className="plain" onClick={() => setEverywhere(true)}>
          Sign out on every device…
        </button>
      </section>
      {ask && (
        <Confirm
          title="Replace what is on screen?"
          yes="Replace"
          onNo={() => setAsk(null)}
          onYes={() => {
            ask();
            setAsk(null);
          }}
        >
          <p>
            {s.dirty
              ? 'You have unsaved edits. They will be lost.'
              : 'Your saved draft stays as it is until you save again.'}
          </p>
        </Confirm>
      )}
      {everywhere && (
        <Confirm
          title="Sign out everywhere?"
          yes="Sign out"
          danger
          onNo={() => setEverywhere(false)}
          onYes={() => {
            api('POST', 'auth/logout?everywhere')
              .then(() => location.replace('/admin/'))
              .catch((e: Error) => tell({ kind: 'bad', text: e.message }));
          }}
        >
          <p>
            {s.dirty
              ? 'You have unsaved edits. They will be lost.'
              : 'You will need to sign in with GitHub again.'}
          </p>
        </Confirm>
      )}
    </>
  );
}
