import * as D from '../data';
import type { SectionId, Skill } from '../../cms/schema';
import { Markdown } from './Markdown';
import { Prompt } from './Prompt';

/* One component per section. They only lay out what content/site.json provides; no personal details belong here.
   Each popup is one or two panes on a shared grid, and every pane starts with its command and heading, so the tops line up.
   `head` is the section's own command and title; it opens the first pane. A field left empty is not shown. */

type Maybe<T = string> = T | null;
const Out = ({ href, children }: { href: string; children: React.ReactNode }) => <a className="link" href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
const Row = ({ label, children }: { label: React.ReactNode; children: React.ReactNode }) => <div><dt>{label}</dt><dd>{children}</dd></div>;
/** What `ls` really prints for an empty folder, and then what that means. */
const Empty = ({ head, children }: { head: React.ReactNode; children: React.ReactNode }) => <section className="pane">{head}<p className="soft">total 0</p><p>{children}</p></section>;
interface Props { head: React.ReactNode }
const Tags = ({ of }: { of: string[] }) => <ul className="tags">{of.map((t) => <li key={t}>{t}</li>)}</ul>;
const joined = (...parts: Maybe<string>[]) => parts.filter(Boolean).join(', ') || null;
const month = (m: Maybe) => m && new Date(`${m}-15T12:00:00Z`).toLocaleDateString('en', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const span = (a: Maybe<string | number>, b: Maybe<string | number>) => (a && b ? `${a} – ${b}` : a || b ? String(a ?? b) : null);
const isImage = (f: string) => /\.(png|jpg|webp)$/.test(f);

function About({ head }: Props) {
  const p = D.profile;
  const facts = ([['Name', p.fullName], ['Status', p.status], ['Location', p.location], ['Studying', p.currentEducation], ['Goals', p.goals], ['Experience', p.experience]] as [string, Maybe][]).filter(([, v]) => v);
  return <div className="panes">
    <section className="pane">
      <div className={p.photo ? 'intro with-photo' : 'intro'}>{head}
        {p.photo && <img className="portrait" src={p.photo} alt={p.fullName} width="168" height="168" />}
        <div className="words">{p.introduction && <Markdown text={p.introduction} />}{p.biography && <Markdown text={p.biography} />}</div>
      </div>
      <dl className="rows">{facts.map(([k, v]) => <Row key={k} label={k}>{v}</Row>)}{p.interests.length > 0 && <Row label="Interests"><Tags of={p.interests} /></Row>}</dl>
    </section>
    {D.education.length > 0 && <section className="pane">
      <div className="head"><Prompt run="cat education.txt" note="my studies" /><h3>Education</h3></div>
      <ol className="timeline">{D.education.map((e) => {
        const years = e.status === 'ongoing' && e.startYear ? `${e.startYear} – ${e.endYear ? `${e.endYear} (expected)` : 'present'}` : span(e.startYear, e.endYear), where = joined(e.institution, e.location), when = joined(years, e.status === 'planned' ? 'Planned' : null);
        return <li key={e.id} data-now={e.status === 'ongoing' || undefined}><h4>{e.qualification}</h4>{e.field && <p>{e.field}</p>}{where && <p className="soft">{where}</p>}{when && <p className="soft">{when}</p>}{e.description && <Markdown text={e.description} />}{e.image && <p className="links"><Out href={e.image}>View certificate</Out></p>}</li>; })}</ol>
    </section>}
  </div>;
}

const skillGroups = [['current', 'Using now'], ['learning', 'Learning'], ['future', 'Exploring next']] as const;
/** Skills with nothing more to say are tags; the others get their own line, with their description, icon and projects. */
function SkillList({ skills }: { skills: Skill[] }) {
  const plain = skills.filter((s) => !s.description && !s.icon && !s.projects.length), rich = skills.filter((s) => !plain.includes(s)), groups = [...new Set(plain.map((s) => s.category))];
  return <>
    {plain.length > 0 && (plain.length > 6 && groups.length > 1 ? groups.map((g) => <div className="item" key={g}><p className="soft">{g}</p><Tags of={plain.filter((s) => s.category === g).map((s) => s.name)} /></div>) : <Tags of={plain.map((s) => s.name)} />)}
    {rich.map((s) => { const used = D.projects.filter((p) => s.projects.includes(p.id)).map((p) => p.name); return (
      <div className="item" key={s.id}><p>{s.icon && <img className="skill-icon" src={s.icon} alt="" width="20" height="20" />}<b>{s.name}</b></p>{s.description && <p className="soft">{s.description}</p>}{used.length > 0 && <p className="soft">Used in {used.join(', ')}</p>}</div>); })}
  </>;
}
function Services({ head }: Props) {
  if (!D.career.length && !D.services.length && !D.skills.length) return <Empty head={head}>Nothing here yet.</Empty>;
  const services = D.services.length > 0 && <ul className={D.career.length ? 'cards one' : 'cards'}>{D.services.map((s) => <li className="card" key={s.id}><h3>{s.title}</h3>{s.detail && <p>{s.detail}</p>}</li>)}</ul>;
  const groups = skillGroups.map(([k, name]) => [name, D.skills.filter((s) => s.status === k)] as const).filter(([, l]) => l.length);
  return <>
    <div className="panes">
      <section className="pane">{head}{D.career.length ? <ol className="timeline">{D.career.map((e) => {
        const from = month(e.start), to = month(e.end), when = e.status === 'current' && from ? `${from} – ${to ?? 'present'}` : span(from, to), about = joined(e.organization, e.location), line = e.status === 'goal' ? 'Goal' : joined(e.kind, when);
        return <li key={e.id} data-now={e.status === 'current' || undefined}><h4>{e.role}</h4>{about && <p>{about}</p>}{line && <p className="soft">{line}</p>}{e.description && <Markdown text={e.description} />}</li>; })}</ol> : services}</section>
      {D.career.length > 0 && services && <section className="pane"><div className="head"><Prompt run="ls services/" note="what I offer" /><h3>Services</h3></div>{services}</section>}
    </div>
    {groups.length > 0 && <section className="pane below"><div className="head"><Prompt run="ls skills/" note="what I know" /><h3>Skills</h3></div>
      <div className="thirds">{groups.map(([name, l]) => <div className="group" key={name}><h4>{name}</h4><SkillList skills={l} /></div>)}</div></section>}
  </>;
}

function Projects({ head }: Props) {
  if (!D.projects.length) return <Empty head={head}>No projects yet.</Empty>;
  return <section className="pane">{head}<ul className={D.projects.length > 1 ? 'cards projects' : 'cards projects solo'}>{D.projects.map((p) => { const meta = joined(p.featured ? 'Featured' : null, p.status, span(month(p.start), month(p.end))); return (
    <li className="card" key={p.id}>
      {p.cover && <img className="cover" src={p.cover} alt={p.coverAlt ?? ''} width="640" height="360" loading="lazy" decoding="async" />}
      <div className="card-text">
        <h3>{p.name}</h3>
        {meta && <p className="soft">{meta}</p>}
        {p.summary && <p>{p.summary}</p>}
        {p.stack.length > 0 && <Tags of={p.stack} />}
        {(p.details || p.gallery.length > 0) && <details><summary className="link">More about this project</summary>
          {p.details && <Markdown text={p.details} />}
          {p.gallery.length > 0 && <div className="gallery">{p.gallery.map((g, i) => <a key={g.file} href={g.file} target="_blank" rel="noopener"><img src={g.file} alt={g.alt || `${p.name}, screenshot ${i + 1}`} width="320" height="180" loading="lazy" decoding="async" /></a>)}</div>}
        </details>}
        {(p.github || p.demo) && <p className="links">{p.github && <Out href={p.github}>GitHub</Out>}{p.demo && <Out href={p.demo}>Live demo</Out>}</p>}
      </div>
    </li>); })}</ul></section>;
}

function Credentials({ head }: Props) {
  const names = { Certificate: 'Certificates', Academic: 'Academic', Award: 'Awards' };
  if (!D.achievements.length) return <Empty head={head}>No credentials yet.</Empty>;
  return <section className="pane">{head}{(['Certificate', 'Academic', 'Award'] as const).map((k) => { const l = D.achievements.filter((c) => c.kind === k); return l.length > 0 && (
    <div className="group" key={k}><h4>{names[k]}</h4><ul className="cards">{l.map((c) => { const by = joined(c.issuer, month(c.date), c.credentialId && `ID ${c.credentialId}`); return <li className="card" key={c.id}><h3>{c.title}</h3>{by && <p className="soft">{by}</p>}{c.description && <Markdown text={c.description} />}
      {(c.link || c.file) && <p className="links">{c.link && <Out href={c.link}>Verify<span className="sr"> {c.title}</span></Out>}{c.file && <Out href={c.file}>View certificate<span className="sr">: {c.title}</span></Out>}</p>}</li>; })}</ul></div>); })}</section>;
}

function Documents({ head }: Props) {
  if (!D.documents.length) return <Empty head={head}>No documents yet.</Empty>;
  return <section className="pane">{head}<ul className="cards">{D.documents.map((d) => <li className="card" key={d.id}><h3>{d.title}</h3>{d.description && <p>{d.description}</p>}
    <p className="links">{d.file && (isImage(d.file) ? <Out href={d.file}>View<span className="sr"> {d.title}</span></Out> : <a className="link" href={d.file} download>Download<span className="sr"> {d.title}</span></a>)}{d.link && <Out href={d.link}>Read<span className="sr"> {d.title}</span></Out>}</p></li>)}</ul></section>;
}

function Contact({ head }: Props) {
  const { email, invitation, topics, links } = D.contact;
  if (!email && !links.length) return <section className="pane">{head}<p>Contact details are not listed yet.</p></section>;
  return <div className="panes">
    <section className="pane">{head}
      {invitation && <p>{invitation}</p>}
      {email && <div className="card mail"><h3>Email</h3><a className="link address" href={`mailto:${email}`}>{email}</a></div>}
      {email && topics.length > 0 && <div className="group"><h4>Start an email about</h4><p className="links">{topics.map((t) => <a key={t} className="link" href={`mailto:${email}?subject=${encodeURIComponent(t)}`}>{t}</a>)}</p></div>}
    </section>
    {links.length > 0 && <section className="pane"><div className="head"><Prompt run="ls links/" note="find me elsewhere" /><h3>Links</h3></div>
      <dl className="rows">{links.map((l) => <Row key={l.id} label={l.label}><Out href={l.url!}>{l.url!.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</Out></Row>)}</dl></section>}
  </div>;
}

export const sections: Record<SectionId, React.ComponentType<Props>> = { about: About, services: Services, projects: Projects, credentials: Credentials, documents: Documents, contact: Contact };
