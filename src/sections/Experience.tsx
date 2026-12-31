import type { Career } from '../../cms/schema';
import { Icon } from '../components/Icon';
import { Markdown } from '../components/Markdown';
import { career } from '../data';
import { Empty, joined, month, span, type SectionProps } from './shared';

/** The small line under a title: what kind of work, when and where. */
function metaOf(entry: Career) {
  if (entry.status === 'goal') return joined('Goal', entry.location);
  const from = month(entry.start);
  const to = month(entry.end);
  const when = entry.status === 'current' && from ? `${from} – ${to ?? 'present'}` : span(from, to);
  return joined(entry.kind === 'none' ? null : entry.kind, when, entry.location);
}

export function Experience({ head, onOpen }: SectionProps) {
  if (!career.length) {
    return (
      <Empty head={head} onOpen={onOpen}>
        Nothing listed yet.
      </Empty>
    );
  }
  return (
    <section className="pane">
      {head}
      <ul className="jobs">
        {career.map((entry) => {
          const title = joined(entry.role, entry.organization)!;
          const meta = metaOf(entry);
          return (
            <li key={entry.id}>
              <Icon name={entry.icon} title={title} />
              <div>
                <h3>{title}</h3>
                {meta && <p className="soft">{meta}</p>}
                {entry.description && <Markdown text={entry.description} />}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
