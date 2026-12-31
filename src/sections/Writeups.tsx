import type { Writeup } from '../../cms/schema';
import { Library, type LibraryItem } from '../components/Library';
import { Markdown, placed } from '../components/Markdown';
import { writeups } from '../data';
import { beginning, Empty, hostOf, month, Out, type SectionProps } from './shared';

const FILTERS = { 'Write-up': 'Write-ups', Blog: 'Blogs', Guide: 'Guides', Notes: 'Notes' };
/** On the card when there is no picture. */
const DRAWINGS = { 'Write-up': 'flag', Blog: 'pencil', Guide: 'terminal', Notes: 'book' } as const;
const LEVELS = ['Easy', 'Medium', 'Hard'];
const WORDS_PER_MINUTE = 200;

const readingTime = (text: string) =>
  `${Math.max(1, Math.round(text.split(/\s+/).length / WORDS_PER_MINUTE))} min read`;

/** One, two or three filled dots, and the word. */
const Level = ({ of: level }: { of: string }) => (
  <span className="level">
    {LEVELS.map((name, i) => (
      <i key={name} data-on={i <= LEVELS.indexOf(level) || undefined} />
    ))}
    {level}
  </span>
);

/** The small line under the title. */
const Facts = ({ of: { platform, level, date, body } }: { of: Writeup }) => (
  <p className="soft facts">
    {platform && <span>{platform}</span>}
    {level !== 'none' && <Level of={level} />}
    {date && <span>{month(date)}</span>}
    {body && <span>{readingTime(body)}</span>}
  </p>
);

/** The text, with its screenshots where it asks for them. The others follow at the end. */
function Text({ of: { title, summary, body, gallery } }: { of: Writeup }) {
  const picture = (number: number) => {
    const shot = gallery[number - 1];
    return (
      shot && (
        <figure key={shot.file}>
          <a href={shot.file} target="_blank" rel="noopener">
            <img
              src={shot.file}
              alt={shot.alt || `${title}, screenshot ${number}`}
              loading="lazy"
              decoding="async"
            />
          </a>
          {shot.alt && <figcaption className="soft">{shot.alt}</figcaption>}
        </figure>
      )
    );
  };
  const used = placed(body ?? '');
  return (
    <div className="written">
      {summary && <p className="lead">{summary}</p>}
      {body && <Markdown text={body} picture={picture} />}
      {gallery.map((_, i) => !used.includes(i + 1) && picture(i + 1))}
    </div>
  );
}

function toItem(entry: Writeup): LibraryItem {
  const { id, title, link, body, gallery, summary, tags } = entry;
  const kind = entry.kind ?? 'Write-up';
  /** With nothing but a link, the card leads straight there. */
  const elsewhere = !body && !gallery.length ? link : null;
  return {
    id,
    kind,
    title,
    cover: gallery[0]?.file,
    drawing: DRAWINGS[kind],
    facts: <Facts of={entry} />,
    says: summary ?? beginning(body),
    tags,
    invitation: elsewhere ? `Read it at ${hostOf(elsewhere)}` : 'Read',
    elsewhere,
    page: <Text of={entry} />,
    links: link && <Out href={link}>Also at {hostOf(link)}</Out>,
  };
}

/** Write-ups, blogs, guides and notes. */
export function Writeups({ head, onOpen }: SectionProps) {
  if (!writeups.length) {
    return (
      <Empty head={head} onOpen={onOpen}>
        Nothing written yet.
      </Empty>
    );
  }
  return <Library head={head} filters={FILTERS} items={writeups.map(toItem)} />;
}
