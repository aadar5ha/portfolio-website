import * as D from '../data';
import { useState } from 'react';
import type { IconName, SectionId } from '../../cms/schema';
import { Markdown, placed, words } from './Markdown';
import { Icon } from './Icon';
import { Library } from './Library';

/* One component per section, each laid out for what it holds. They only show what content/site.json provides; no personal details belong here.
   `head` is the section's title and opens the first pane. What matters most in a section sits in a `.key` panel. A field left empty is not shown. */

type Maybe<T = string> = T | null;
const Out = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a className="link" href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);
const Row = ({ label, children }: { label: React.ReactNode; children: React.ReactNode }) => (
  <div>
    <dt>{label}</dt>
    <dd>{children}</dd>
  </div>
);
/** Says so plainly when a section has nothing yet, and points to one that has. */
const Empty = ({ head, onOpen, children }: Props & { children: React.ReactNode }) => {
  const filled: SectionId = D.projects.length ? 'projects' : 'about';
  const to = D.checkpoints.find((c) => c.id === filled);
  return (
    <section className="pane">
      {head}
      <div className="key empty">
        <p>{children}</p>
        {to && (
          <p className="links">
            <button type="button" className="link" onClick={() => onOpen(filled)}>
              See {to.title}
            </button>
          </p>
        )}
      </div>
    </section>
  );
};
interface Props {
  head: React.ReactNode;
  onOpen: (id: SectionId) => void;
}
const Tags = ({ of }: { of: string[] }) => (
  <ul className="tags">
    {of.map((t) => (
      <li key={t}>{t}</li>
    ))}
  </ul>
);
const joined = (...parts: Maybe<string>[]) => parts.filter(Boolean).join(', ') || null;
const month = (m: Maybe) =>
  m &&
  new Date(`${m}-15T12:00:00Z`).toLocaleDateString('en', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
const span = (a: Maybe<string | number>, b: Maybe<string | number>) =>
  a && b ? `${a} – ${b}` : a || b ? String(a ?? b) : null;

function About({ head }: Props) {
  const p = D.profile;
  const facts = (
    [
      ['Name', p.fullName],
      ['Status', p.status],
      ['Location', p.location],
      ['Studying', p.currentEducation],
      ['Goals', p.goals],
      ['Experience', p.experience],
    ] as [string, Maybe][]
  ).filter(([, v]) => v);
  return (
    <div className="panes">
      <section className="pane">
        <div className="intro">
          {p.photo && <img className="portrait" src={p.photo} alt={p.fullName} width="168" height="168" />}
          {head}
        </div>
        {p.introduction && (
          <div className="lead">
            <Markdown text={p.introduction} />
          </div>
        )}
        {p.biography && <Markdown text={p.biography} />}
        <dl className="key rows">
          {facts.map(([k, v]) => (
            <Row key={k} label={k}>
              {v}
            </Row>
          ))}
          {p.interests.length > 0 && (
            <Row label="Interests">
              <Tags of={p.interests} />
            </Row>
          )}
        </dl>
      </section>
      {(D.education.length > 0 || D.cv) && (
        <section className="pane">
          {D.education.length > 0 && (
            <div id="pane-education">
              <div className="head">
                <h3>Education</h3>
              </div>
              <ol className="timeline">
                {[...D.education]
                  .sort((a, b) => Number(b.status === 'ongoing') - Number(a.status === 'ongoing'))
                  .map((e) => {
                    const years =
                      e.status === 'ongoing' && e.startYear
                        ? `${e.startYear} – ${e.endYear ? `${e.endYear} (expected)` : 'present'}`
                        : span(e.startYear, e.endYear);
                    const where = joined(e.institution, e.location);
                    return (
                      <li key={e.id} data-now={e.status === 'ongoing' || undefined}>
                        <p className="chip">
                          {{ ongoing: 'Now', completed: 'Completed', planned: 'Planned' }[e.status]}
                        </p>
                        <h4>{e.qualification}</h4>
                        {e.field && <p>{e.field}</p>}
                        {where && <p>{where}</p>}
                        {years && <p className="soft">{years}</p>}
                        {e.description && <Markdown text={e.description} />}
                        {e.image && (
                          <p className="links">
                            <Out href={e.image}>View certificate</Out>
                          </p>
                        )}
                      </li>
                    );
                  })}
              </ol>
            </div>
          )}
          {D.cv && (
            <div id="pane-cv">
              <div className="head">
                <h3>CV</h3>
              </div>
              <p className="links">
                <a className="link" {...D.cv}>
                  Download my CV
                </a>
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/** One line of work: a drawing, what it is, and a few plain sentences. */
const Job = ({ icon, title, meta, text }: { icon?: IconName; title: string; meta?: Maybe; text: Maybe }) => (
  <li>
    <Icon name={icon} title={title} />
    <div>
      <h3>{title}</h3>
      {meta && <p className="soft">{meta}</p>}
      {text && <Markdown text={text} />}
    </div>
  </li>
);
function Experience({ head, onOpen }: Props) {
  if (!D.career.length)
    return (
      <Empty head={head} onOpen={onOpen}>
        Nothing listed yet.
      </Empty>
    );
  return (
    <section className="pane">
      {head}
      <ul className="jobs">
        {D.career.map((e) => {
          const from = month(e.start);
          const to = month(e.end);
          const when = e.status === 'current' && from ? `${from} – ${to ?? 'present'}` : span(from, to);
          const kind = e.kind === 'none' ? null : e.kind;
          return (
            <Job
              key={e.id}
              icon={e.icon}
              title={joined(e.role, e.organization)!}
              meta={e.status === 'goal' ? joined('Goal', e.location) : joined(kind, when, e.location)}
              text={e.description}
            />
          );
        })}
      </ul>
    </section>
  );
}

const Gallery = ({ of, name }: { of: { file: string; alt: string }[]; name: string }) =>
  of.length > 0 && (
    <div className="gallery">
      {of.map((g, i) => (
        <a key={g.file} href={g.file} target="_blank" rel="noopener">
          <img
            src={g.file}
            alt={g.alt || `${name}, screenshot ${i + 1}`}
            width="320"
            height="180"
            loading="lazy"
            decoding="async"
          />
        </a>
      ))}
    </div>
  );
function Projects({ head, onOpen }: Props) {
  if (!D.projects.length)
    return (
      <Empty head={head} onOpen={onOpen}>
        No projects yet.
      </Empty>
    );
  return (
    <section className="pane">
      {head}
      <ul className={D.projects.length > 1 ? 'cards projects' : 'cards projects solo'}>
        {D.projects.map((p) => {
          const meta = joined(p.featured ? 'Featured' : null, p.status, span(month(p.start), month(p.end)));
          return (
            <li className="card" key={p.id}>
              {p.cover && (
                <img
                  className="cover"
                  src={p.cover}
                  alt={p.coverAlt ?? ''}
                  width="640"
                  height="360"
                  loading="lazy"
                  decoding="async"
                />
              )}
              <div className="card-text">
                <h3>{p.name}</h3>
                {meta && <p className="soft">{meta}</p>}
                {p.summary && <p>{p.summary}</p>}
                {p.stack.length > 0 && <Tags of={p.stack} />}
                {(p.details || p.gallery.length > 0) && (
                  <details>
                    <summary className="link">More about this project</summary>
                    {p.details && <Markdown text={p.details} />}
                    <Gallery of={p.gallery} name={p.name} />
                  </details>
                )}
                {(p.github || p.demo) && (
                  <p className="links">
                    {p.github && <Out href={p.github}>GitHub</Out>}
                    {p.demo && <Out href={p.demo}>Live demo</Out>}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Services({ head, onOpen }: Props) {
  if (!D.services.length)
    return (
      <Empty head={head} onOpen={onOpen}>
        No services listed yet.
      </Empty>
    );
  const { email } = D.contact;
  return (
    <section className="pane">
      {head}
      <ul className="cards offers">
        {D.services.map((s) => (
          <li className="card" key={s.id}>
            <Icon name={s.icon} title={s.title} />
            <h3>{s.title}</h3>
            {s.description && <Markdown text={s.description} />}
            {s.includes.length > 0 && <Tags of={s.includes} />}
            {email && (
              <p className="links">
                <a className="link" href={`mailto:${email}?subject=${encodeURIComponent(s.title)}`}>
                  Ask about this<span className="sr">: {s.title}</span>
                </a>
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** In the order they are shown. */
const STAGES = { current: 'Using now', learning: 'Learning', future: 'Exploring next' };
const level = (percent: number) => (percent < 45 ? 'Beginner' : percent < 80 ? 'Intermediate' : 'Advanced');
/** Two columns of bars, filled with the owner's own percentage. A skill without one has no bar. */
function Skills({ head, onOpen }: Props) {
  if (!D.skills.length)
    return (
      <Empty head={head} onOpen={onOpen}>
        No skills listed yet.
      </Empty>
    );
  const several = new Set(D.skills.map((s) => s.category)).size > 1;
  const order = Object.keys(STAGES);
  return (
    <section className="pane">
      {head}
      <ul className="skills">
        {[...D.skills]
          .sort(
            (a, b) =>
              order.indexOf(a.status) - order.indexOf(b.status) || (b.percent ?? 0) - (a.percent ?? 0),
          )
          .map((s) => {
            const used = D.projects.filter((p) => s.projects.includes(p.id)).map((p) => p.name);
            return (
              <li key={s.id}>
                <div className="skill-top">
                  {s.icon && <img src={s.icon} alt="" width="20" height="20" />}
                  <h3>{s.name}</h3>
                  {s.percent && <b>{s.percent}%</b>}
                </div>
                {s.percent && (
                  <div className="meter" aria-hidden="true">
                    <i style={{ width: `${s.percent}%` }} />
                  </div>
                )}
                <Tags
                  of={[
                    s.percent && level(s.percent),
                    STAGES[s.status],
                    s.years,
                    several && s.category !== s.name && s.category,
                  ].filter((t): t is string => !!t)}
                />
                {s.description && <p>{s.description}</p>}
                {used.length > 0 && <p className="soft">Used in {used.join(', ')}</p>}
              </li>
            );
          })}
      </ul>
    </section>
  );
}

const cut = (text: Maybe) => {
  const t = text ? words(text) : '';
  return t.length > 140 ? `${t.slice(0, 140).replace(/\s+\S*$/, '')}…` : t;
};
const host = (link: string) => new URL(link).hostname.replace(/^www\./, '');
/** What was earned, with its proof: a picture is shown large, a document has a button. */
function Credentials({ head, onOpen }: Props) {
  if (!D.achievements.length)
    return (
      <Empty head={head} onOpen={onOpen}>
        No credentials yet.
      </Empty>
    );
  return (
    <Library
      head={head}
      plural={{ Certificate: 'Certificates', Academic: 'Academic', Award: 'Awards' }}
      items={D.achievements.map((c) => {
        const image = c.file && !/\.(pdf|docx)$/i.test(c.file) ? c.file : null;
        const facts = (
          [
            ['Result', c.result],
            ['Issued by', c.issuer],
            ['Date', month(c.date)],
            ['Credential ID', c.credentialId],
          ] as [string, Maybe | undefined][]
        ).filter(([, v]) => v);
        return {
          id: c.id,
          kind: c.kind,
          title: c.title,
          cover: image,
          drawing: ({ Certificate: 'certificate', Academic: 'cap', Award: 'medal' } as const)[c.kind],
          tags: c.tags ?? [],
          says: cut(c.description),
          go: c.file ? 'View certificate' : 'See details',
          facts: (c.result || c.issuer || c.date) && (
            <p className="soft facts">
              {c.result && <span className="result">{c.result}</span>}
              {c.issuer && <span>{c.issuer}</span>}
              {c.date && <span>{month(c.date)}</span>}
            </p>
          ),
          page: (
            <div className="proof">
              {image && (
                <a className="paper-proof" href={image} target="_blank" rel="noopener">
                  <img src={image} alt={`${c.kind}: ${c.title}`} decoding="async" />
                </a>
              )}
              <div>
                {facts.length > 0 && (
                  <dl className="key rows">
                    {facts.map(([k, v]) => (
                      <Row key={k} label={k}>
                        {v}
                      </Row>
                    ))}
                  </dl>
                )}
                {c.description && (
                  <div className="written">
                    <Markdown text={c.description} />
                  </div>
                )}
              </div>
            </div>
          ),
          links: (c.link || c.file) && (
            <>
              {c.link && <Out href={c.link}>Verify at {host(c.link)}</Out>}
              {c.file && <Out href={c.file}>{image ? 'Open full size' : 'Open the certificate'}</Out>}
            </>
          ),
        };
      })}
    />
  );
}

const LEVELS = ['Easy', 'Medium', 'Hard'];
const minutes = (text: string) => `${Math.max(1, Math.round(text.split(/\s+/).length / 200))} min read`;
/** Write-ups, blogs, guides and notes. One with only a link leads there; the others open here. */
function Writeups({ head, onOpen }: Props) {
  if (!D.writeups.length)
    return (
      <Empty head={head} onOpen={onOpen}>
        Nothing written yet.
      </Empty>
    );
  return (
    <Library
      head={head}
      plural={{ 'Write-up': 'Write-ups', Blog: 'Blogs', Guide: 'Guides', Notes: 'Notes' }}
      items={D.writeups.map((w) => {
        const kind = w.kind ?? 'Write-up';
        const away = !w.body && !w.gallery.length ? w.link : null;
        const used = placed(w.body ?? '');
        const picture = (n: number) => {
          const g = w.gallery[n - 1];
          return (
            g && (
              <figure key={g.file}>
                <a href={g.file} target="_blank" rel="noopener">
                  <img
                    src={g.file}
                    alt={g.alt || `${w.title}, screenshot ${n}`}
                    loading="lazy"
                    decoding="async"
                  />
                </a>
                {g.alt && <figcaption className="soft">{g.alt}</figcaption>}
              </figure>
            )
          );
        };
        return {
          id: w.id,
          kind,
          title: w.title,
          cover: w.gallery[0]?.file,
          drawing: ({ 'Write-up': 'flag', Blog: 'pencil', Guide: 'terminal', Notes: 'book' } as const)[kind],
          tags: w.tags,
          says: w.summary ?? cut(w.body),
          away,
          go: away ? `Read it at ${host(away)}` : 'Read',
          facts: (
            <p className="soft facts">
              {w.platform && <span>{w.platform}</span>}
              {w.level !== 'none' && (
                <span className="level">
                  {LEVELS.map((l, i) => (
                    <i key={l} data-on={i <= LEVELS.indexOf(w.level) || undefined} />
                  ))}
                  {w.level}
                </span>
              )}
              {w.date && <span>{month(w.date)}</span>}
              {w.body && <span>{minutes(w.body)}</span>}
            </p>
          ),
          page: (
            <div className="written">
              {w.summary && <p className="lead">{w.summary}</p>}
              {w.body && <Markdown text={w.body} picture={picture} />}
              {w.gallery.map((_, i) => !used.includes(i + 1) && picture(i + 1))}
            </div>
          ),
          links: w.link && <Out href={w.link}>Also at {host(w.link)}</Out>,
        };
      })}
    />
  );
}

/** For visitors whose browser has no email program behind `mailto:`. */
function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="link"
      onClick={() => {
        navigator.clipboard
          ?.writeText(text)
          .then(() => {
            setDone(true);
            setTimeout(() => setDone(false), 2000);
          })
          .catch(() => {});
      }}
    >
      <span aria-live="polite">{done ? 'Copied' : 'Copy address'}</span>
    </button>
  );
}
function Contact({ head }: Props) {
  const { email, invitation, topics, links } = D.contact;
  if (!email && !links.length)
    return (
      <section className="pane">
        {head}
        <p>Contact details are not listed yet.</p>
      </section>
    );
  return (
    <div className="panes">
      <section className="pane">
        {head}
        {invitation && (
          <div className="lead">
            <p>{invitation}</p>
          </div>
        )}
        {email && (
          <div className="key mail">
            <h3>Email</h3>
            <a className="address" href={`mailto:${email}`}>
              {email}
            </a>
            <p className="links">
              <a className="link" href={`mailto:${email}`}>
                Write an email
              </a>
              <Copy text={email} />
            </p>
            {topics.length > 0 && (
              <>
                <h4>Start an email about</h4>
                <p className="links">
                  {topics.map((t) => (
                    <a key={t} className="link" href={`mailto:${email}?subject=${encodeURIComponent(t)}`}>
                      {t}
                    </a>
                  ))}
                </p>
              </>
            )}
          </div>
        )}
      </section>
      {links.length > 0 && (
        <section className="pane">
          <div className="head">
            <h3>Links</h3>
          </div>
          <dl className="rows stacked">
            {links.map((l) => (
              <Row key={l.id} label={l.label}>
                <Out href={l.url!}>{l.url!.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</Out>
              </Row>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}

export const sections: Record<SectionId, React.ComponentType<Props>> = {
  about: About,
  projects: Projects,
  services: Services,
  skills: Skills,
  experience: Experience,
  credentials: Credentials,
  writeups: Writeups,
  contact: Contact,
};
