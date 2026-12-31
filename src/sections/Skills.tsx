import type { Skill } from '../../cms/schema';
import { Tags } from '../components/Tags';
import { projects, skills } from '../data';
import { Empty, type SectionProps } from './shared';

/** In the order they are shown. */
const STAGES = { current: 'Using now', learning: 'Learning', future: 'Exploring next' };
const order = Object.keys(STAGES);

const sorted = [...skills].sort(
  (a, b) => order.indexOf(a.status) - order.indexOf(b.status) || (b.percent ?? 0) - (a.percent ?? 0),
);
/** A category is only worth a word when there is more than one. */
const severalCategories = new Set(skills.map((skill) => skill.category)).size > 1;

function level(percent: number) {
  if (percent < 45) return 'Beginner';
  return percent < 80 ? 'Intermediate' : 'Advanced';
}

const tagsOf = (skill: Skill) =>
  [
    skill.percent && level(skill.percent),
    STAGES[skill.status],
    skill.years,
    severalCategories && skill.category !== skill.name && skill.category,
  ].filter((tag): tag is string => !!tag);

/** Two columns of bars, filled with the owner's own percentage. A skill without one has no bar. */
export function Skills({ head, onOpen }: SectionProps) {
  if (!skills.length) {
    return (
      <Empty head={head} onOpen={onOpen}>
        No skills listed yet.
      </Empty>
    );
  }
  return (
    <section className="pane">
      {head}
      <ul className="skills">
        {sorted.map((skill) => {
          const usedIn = projects.filter((p) => skill.projects.includes(p.id)).map((p) => p.name);
          return (
            <li key={skill.id}>
              <div className="skill-top">
                {skill.icon && <img src={skill.icon} alt="" width="20" height="20" />}
                <h3>{skill.name}</h3>
                {skill.percent && <b>{skill.percent}%</b>}
              </div>
              {skill.percent && (
                <div className="meter" aria-hidden="true">
                  <i style={{ width: `${skill.percent}%` }} />
                </div>
              )}
              <Tags of={tagsOf(skill)} />
              {skill.description && <p>{skill.description}</p>}
              {usedIn.length > 0 && <p className="soft">Used in {usedIn.join(', ')}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
