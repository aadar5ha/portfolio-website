import * as D from '../data';
import type { IconName, SectionId, Skill } from '../../cms/schema';
import { Markdown } from './Markdown';
import { Icon } from './Icon';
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
    {D.education.length > 0 && <section className="pane" id="pane-education">
      <div className="head"><Prompt run="cat education.txt" note="my studies" /><h3>Education</h3></div>
      <ol className="timeline">{D.education.map((e) => {
        const years = e.status === 'ongoing' && e.startYear ? `${e.startYear} – ${e.endYear ? `${e.endYear} (expected)` : 'present'}` : span(e.startYear, e.endYear), where = joined(e.institution, e.location), when = joined(years, e.status === 'planned' ? 'Planned' : null);
        return <li key={e.id} data-now={e.status === 'ongoing' || undefined}><h4>{e.qualification}</h4>{e.field && <p>{e.field}</p>}{where && <p className="soft">{where}</p>}{when && <p className="soft">{when}</p>}{e.description && <Markdown text={e.description} />}{e.image && <p className="links"><Out href={e.image}>View certificate</Out></p>}</li>; })}</ol>
    </section>}
  </div>;
}

/** One line of work: a drawing, what it is, and a few plain sentences. */
const Job = ({ icon, title, meta, text }: { icon?: IconName; title: string; meta?: Maybe; text: Maybe }) => <li><Icon name={icon} title={title} /><div><h3>{title}</h3>{meta && <p className="soft">{meta}</p>}{text && <Markdown text={text} />}</div></li>;
const skillGroups = [['current', 'Using now'], ['learning', 'Learning'], ['future', 'Exploring next']] as const;
/** Skills with a description get their own lines; the others are tags. */
function SkillList({ skills }: { skills: Skill[] }) {
  const plain = skills.filter((s) => !s.description && !s.icon && !s.projects.length), rich = skills.filter((s) => !plain.includes(s));
  return <div className="skill-list">
    {rich.length > 0 && <dl>{rich.map((s) => { const used = D.projects.filter((p) => s.projects.includes(p.id)).map((p) => p.name); return (
      <div key={s.id}><dt>{s.icon && <img className="skill-icon" src={s.icon} alt="" width="20" height="20" />}{s.name}</dt>{s.description && <dd>{s.description}</dd>}{used.length > 0 && <dd className="soft">Used in {used.join(', ')}</dd>}</div>); })}</dl>}
    {plain.length > 0 && <Tags of={plain.map((s) => s.name)} />}
  </div>;
}
function Experience({ head }: Props) {
  if (!D.career.length) return <Empty head={head}>Nothing listed yet.</Empty>;
  return <section className="pane">{head}<ul className="jobs">{D.career.map((e) => {
    const from = month(e.start), to = month(e.end), when = e.status === 'current' && from ? `${from} – ${to ?? 'present'}` : span(from, to);
    const kind = e.kind === 'none' ? null : e.kind;
    return <Job key={e.id} icon={e.icon} title={joined(e.role, e.organization)!} meta={e.status === 'goal' ? joined('Goal', e.location) : joined(kind, when, e.location)} text={e.description} />; })}</ul></section>;
}

/** Projects on one side, skills on the other, like the introduction and education in About me. `head` belongs to the first. */
function SkillsAndProjects({ head }: Props) {
  if (!D.skills.length && !D.projects.length) return <Empty head={head}>Nothing here yet.</Empty>;
  const groups = skillGroups.map(([k, name]) => [name, D.skills.filter((s) => s.status === k)] as const).filter(([, l]) => l.length);
  const projects = D.projects.length > 0 && <ul className={D.projects.length > 1 ? 'cards projects' : 'cards projects solo'}>{D.projects.map((p) => { const meta = joined(p.featured ? 'Featured' : null, p.status, span(month(p.start), month(p.end))); return (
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
    </li>); })}</ul>;
  const skills = groups.map(([name, l]) => <div className="skill-group" key={name}><h4>{name}</h4><SkillList skills={l} /></div>);
  if (!projects || !skills.length) return <section className="pane">{head}{projects || skills}</section>;
  return <div className="panes">
    <section className="pane" id="pane-projects">{head}{projects}</section>
    <section className="pane" id="pane-skills"><div className="head"><Prompt run="ls skills/" note="what I know" /><h3>Skills</h3></div>{skills}</section>
  </div>;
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

export const sections: Record<SectionId, React.ComponentType<Props>> = { about: About, services: Experience, projects: SkillsAndProjects, credentials: Credentials, documents: Documents, contact: Contact };
