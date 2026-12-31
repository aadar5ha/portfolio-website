import type { Project } from '../../cms/schema';
import { Markdown } from '../components/Markdown';
import { Tags } from '../components/Tags';
import { projects } from '../data';
import { Empty, joined, month, Out, span, type SectionProps } from './shared';

const Gallery = ({ of: project }: { of: Project }) => (
  <div className="gallery">
    {project.gallery.map((picture, i) => (
      <a key={picture.file} href={picture.file} target="_blank" rel="noopener">
        <img
          src={picture.file}
          alt={picture.alt || `${project.name}, screenshot ${i + 1}`}
          width="320"
          height="180"
          loading="lazy"
          decoding="async"
        />
      </a>
    ))}
  </div>
);

function Card({ of: project }: { of: Project }) {
  const { name, cover, summary, stack, details, gallery, github, demo } = project;
  const meta = joined(
    project.featured ? 'Featured' : null,
    project.status,
    span(month(project.start), month(project.end)),
  );
  return (
    <li className="card">
      {cover && (
        <img
          className="cover"
          src={cover}
          alt={project.coverAlt ?? ''}
          width="640"
          height="360"
          loading="lazy"
          decoding="async"
        />
      )}
      <div className="card-text">
        <h3>{name}</h3>
        {meta && <p className="soft">{meta}</p>}
        {summary && <p>{summary}</p>}
        {stack.length > 0 && <Tags of={stack} />}
        {(details || gallery.length > 0) && (
          <details>
            <summary className="link">More about this project</summary>
            {details && <Markdown text={details} />}
            {gallery.length > 0 && <Gallery of={project} />}
          </details>
        )}
        {(github || demo) && (
          <p className="links">
            {github && <Out href={github}>GitHub</Out>}
            {demo && <Out href={demo}>Live demo</Out>}
          </p>
        )}
      </div>
    </li>
  );
}

export function Projects({ head, onOpen }: SectionProps) {
  if (!projects.length) {
    return (
      <Empty head={head} onOpen={onOpen}>
        No projects yet.
      </Empty>
    );
  }
  return (
    <section className="pane">
      {head}
      <ul className={projects.length > 1 ? 'cards projects' : 'cards projects solo'}>
        {projects.map((project) => (
          <Card key={project.id} of={project} />
        ))}
      </ul>
    </section>
  );
}
