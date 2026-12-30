import * as D from '../data';
import type { SectionId, Skill } from '../../cms/schema';
import { Markdown } from './Markdown';
import { Prompt } from './Prompt';

/* One component per section. They only lay out what content/site.json provides; no personal details belong here.
   Everything is built from the same plain rows: a label on the left, the information on the right. A field left empty is not shown. */

type Maybe<T = string> = T | null;
const Out = ({ href, children }: { href: string; children: React.ReactNode }) => <a className="link" href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
const Row = ({ label, children }: { label: React.ReactNode; children: React.ReactNode }) => <div><dt>{label}</dt><dd>{children}</dd></div>;
const Empty = ({ children }: { children: React.ReactNode }) => <p className="soft">{children}</p>;
const joined = (...parts: Maybe<string>[]) => parts.filter(Boolean).join(', ') || null;
const month = (m: Maybe) => m && new Date(`${m}-15T12:00:00Z`).toLocaleDateString('en', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const span = (a: Maybe<string | number>, b: Maybe<string | number>) => (a && b ? `${a} – ${b}` : a || b ? String(a ?? b) : null);
const isImage = (f: string) => /\.(png|jpg|webp)$/.test(f);

function About() {
  const p = D.profile;
  const facts = ([['Name', p.fullName], ['Status', p.status], ['Location', p.location], ['Studying', p.currentEducation], ['Interests', joined(...p.interests)], ['Goals', p.goals], ['Experience', p.experience]] as [string, Maybe][]).filter(([, v]) => v);
  return <div className="split"><div>
    {p.photo && <img className="portrait" src={p.photo} alt={p.fullName} width="120" height="120" />}
    {p.introduction && <Markdown text={p.introduction} />}
    {p.biography && <Markdown text={p.biography} />}
    <dl className="rows">{facts.map(([k, v]) => <Row key={k} label={k}>{v}</Row>)}</dl>
    </div>{D.education.length > 0 && <div>
    <Prompt run="cat education.txt" note="read where I studied" />
    <h3>Education</h3>
    <dl className="rows">{D.education.map((e) => {
      const years = e.status === 'ongoing' && e.startYear ? `${e.startYear} – ${e.endYear ? `${e.endYear} (expected)` : 'present'}` : span(e.startYear, e.endYear), where = joined(e.institution, e.location, years, e.status === 'planned' ? 'Planned' : null);
      return <Row key={e.id} label={e.qualification}>{e.field && <p>{e.field}</p>}{where && <p className="soft">{where}</p>}{e.description && <Markdown text={e.description} />}{e.image && <Out href={e.image}>View certificate</Out>}</Row>; })}</dl>
  </div>}</div>;
}

const skillGroups = [['current', 'Using now'], ['learning', 'Learning'], ['future', 'Exploring next']] as const;
/** Skills with nothing more to say share a line; the others get their own, with their description, icon and projects. */
function SkillList({ skills }: { skills: Skill[] }) {
  const plain = skills.filter((s) => !s.description && !s.icon && !s.projects.length), rich = skills.filter((s) => !plain.includes(s)), groups = [...new Set(plain.map((s) => s.category))];
  const names = (l: Skill[]) => l.map((s) => s.name).join(', ');
  return <>
    {plain.length > 0 && (plain.length > 6 && groups.length > 1 ? groups.map((g) => <p key={g}><span className="soft">{g}: </span>{names(plain.filter((s) => s.category === g))}</p>) : <p>{names(plain)}</p>)}
    {rich.map((s) => { const used = D.projects.filter((p) => s.projects.includes(p.id)).map((p) => p.name); return (
      <div className="item" key={s.id}><p>{s.icon && <img className="skill-icon" src={s.icon} alt="" width="20" height="20" />}{s.name}</p>{s.description && <p className="soft">{s.description}</p>}{used.length > 0 && <p className="soft">Used in {used.join(', ')}</p>}</div>); })}
  </>;
}
function Services() {
  if (!D.services.length && !D.skills.length) return <Empty>Nothing here yet.</Empty>;
  return <div className="split">{D.services.length > 0 && <div>
    <h3>What I offer</h3>
    <dl className="rows">{D.services.map((s) => <Row key={s.id} label={s.title}>{s.detail}</Row>)}</dl>
    </div>}{D.skills.length > 0 && <div>
    <Prompt run="ls skills/" note="list what I know" />
    <h3>Skills</h3>
    <dl className="rows">{skillGroups.map(([k, name]) => { const l = D.skills.filter((s) => s.status === k); return l.length > 0 && <Row key={k} label={name}><SkillList skills={l} /></Row>; })}</dl>
  </div>}</div>;
}

function Projects() {
  if (!D.projects.length) return <Empty>No projects yet.</Empty>;
  return <ul className="entries">{D.projects.map((p) => (
    <li key={p.id}>
      <div>
        <h3>{p.name}</h3>
        <p className="soft">{joined(p.featured ? 'Featured' : null, p.status, span(month(p.start), month(p.end)), p.stack.join(', '))}</p>
        {p.summary && <p>{p.summary}</p>}
        {(p.details || p.gallery.length > 0) && <details><summary className="link">More about this project</summary>
          {p.details && <Markdown text={p.details} />}
          {p.gallery.length > 0 && <div className="gallery">{p.gallery.map((g, i) => <a key={g.file} href={g.file} target="_blank" rel="noopener"><img src={g.file} alt={g.alt || `${p.name}, screenshot ${i + 1}`} width="320" height="180" loading="lazy" decoding="async" /></a>)}</div>}
        </details>}
        {(p.github || p.demo) && <p className="links">{p.github && <Out href={p.github}>GitHub</Out>}{p.demo && <Out href={p.demo}>Live demo</Out>}</p>}
      </div>
      {p.cover && <img src={p.cover} alt={p.coverAlt ?? ''} width="640" height="360" loading="lazy" decoding="async" />}
    </li>))}</ul>;
}

function Credentials() {
  const names = { Certificate: 'Certificates', Academic: 'Academic', Award: 'Awards' };
  if (!D.achievements.length) return <Empty>No credentials yet.</Empty>;
  return <dl className="rows">{(['Certificate', 'Academic', 'Award'] as const).map((k) => { const l = D.achievements.filter((c) => c.kind === k); return l.length > 0 && (
    <Row key={k} label={names[k]}>{l.map((c) => { const by = joined(c.issuer, month(c.date), c.credentialId && `ID ${c.credentialId}`); return <div className="item" key={c.id}><p>{c.title}</p>{by && <p className="soft">{by}</p>}{c.description && <Markdown text={c.description} />}
      {(c.link || c.file) && <p className="links">{c.link && <Out href={c.link}>Verify<span className="sr"> {c.title}</span></Out>}{c.file && <Out href={c.file}>View certificate<span className="sr">: {c.title}</span></Out>}</p>}</div>; })}</Row>); })}</dl>;
}

function Documents() {
  if (!D.documents.length) return <Empty>No documents yet.</Empty>;
  return <dl className="rows">{D.documents.map((d) => <Row key={d.id} label={d.title}>{d.description && <p>{d.description}</p>}
    <p className="links">{d.file && (isImage(d.file) ? <Out href={d.file}>View<span className="sr"> {d.title}</span></Out> : <a className="link" href={d.file} download>Download<span className="sr"> {d.title}</span></a>)}{d.link && <Out href={d.link}>Read<span className="sr"> {d.title}</span></Out>}</p></Row>)}</dl>;
}

function Contact() {
  const { email, invitation, topics, links } = D.contact;
  if (!email && !links.length) return <Empty>Contact details are not listed yet.</Empty>;
  return <>
    {invitation && <p>{invitation}</p>}
    <dl className="rows">
      {email && <Row label="Email"><a className="link" href={`mailto:${email}`}>{email}</a></Row>}
      {links.map((l) => <Row key={l.id} label={l.label}><Out href={l.url!}>{l.url!.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</Out></Row>)}
      {email && topics.length > 0 && <Row label="Write about"><span className="links">{topics.map((t) => <a key={t} className="link" href={`mailto:${email}?subject=${encodeURIComponent(t)}`}>{t}</a>)}</span></Row>}
    </dl>
  </>;
}

export const sections: Record<SectionId, React.ComponentType> = { about: About, services: Services, projects: Projects, credentials: Credentials, documents: Documents, contact: Contact };
