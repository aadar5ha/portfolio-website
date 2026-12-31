import type { ReactNode } from 'react';
import type { Education } from '../../cms/schema';
import { Markdown } from '../components/Markdown';
import { Tags } from '../components/Tags';
import { cv, education, profile } from '../data';
import { joined, Out, Row, span, type Maybe, type SectionProps } from './shared';

const STATUS = { ongoing: 'Now', completed: 'Completed', planned: 'Planned' };

const FACTS: [label: string, value: Maybe][] = [
  ['Name', profile.fullName],
  ['Status', profile.status],
  ['Location', profile.location],
  ['Studying', profile.currentEducation],
  ['Goals', profile.goals],
  ['Experience', profile.experience],
];

/** What is going on now comes first; the rest keeps the owner's order. */
const studies = [...education].sort(
  (a, b) => Number(b.status === 'ongoing') - Number(a.status === 'ongoing'),
);

function years({ status, startYear, endYear }: Education) {
  if (status !== 'ongoing' || !startYear) return span(startYear, endYear);
  return `${startYear} – ${endYear ? `${endYear} (expected)` : 'present'}`;
}

function Study({ of: study }: { of: Education }) {
  const where = joined(study.institution, study.location);
  const when = years(study);
  return (
    <li data-now={study.status === 'ongoing' || undefined}>
      <p className="chip">{STATUS[study.status]}</p>
      <h4>{study.qualification}</h4>
      {study.field && <p>{study.field}</p>}
      {where && <p>{where}</p>}
      {when && <p className="soft">{when}</p>}
      {study.description && <Markdown text={study.description} />}
      {study.image && (
        <p className="links">
          <Out href={study.image}>View certificate</Out>
        </p>
      )}
    </li>
  );
}

/** A part of the page with its own heading. The command line scrolls to it by `id`: `cat education`. */
const Part = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <div id={`pane-${id}`}>
    <div className="head">
      <h3>{title}</h3>
    </div>
    {children}
  </div>
);

export function About({ head }: SectionProps) {
  return (
    <div className="panes">
      <section className="pane">
        <div className="intro">
          {profile.photo && (
            <img className="portrait" src={profile.photo} alt={profile.fullName} width="168" height="168" />
          )}
          {head}
        </div>
        {profile.introduction && (
          <div className="lead">
            <Markdown text={profile.introduction} />
          </div>
        )}
        {profile.biography && <Markdown text={profile.biography} />}
        <dl className="key rows">
          {FACTS.map(
            ([label, value]) =>
              value && (
                <Row key={label} label={label}>
                  {value}
                </Row>
              ),
          )}
          {profile.interests.length > 0 && (
            <Row label="Interests">
              <Tags of={profile.interests} />
            </Row>
          )}
        </dl>
      </section>

      {(studies.length > 0 || cv) && (
        <section className="pane">
          {studies.length > 0 && (
            <Part id="education" title="Education">
              <ol className="timeline">
                {studies.map((study) => (
                  <Study key={study.id} of={study} />
                ))}
              </ol>
            </Part>
          )}
          {cv && (
            <Part id="cv" title="CV">
              <p className="links">
                <a className="link" {...cv}>
                  Download my CV
                </a>
              </p>
            </Part>
          )}
        </section>
      )}
    </div>
  );
}
