import type { Achievement } from '../../cms/schema';
import { Library, type LibraryItem } from '../components/Library';
import { Markdown } from '../components/Markdown';
import { achievements } from '../data';
import { beginning, Empty, hostOf, month, Out, Row, type Maybe, type SectionProps } from './shared';

const FILTERS = { Certificate: 'Certificates', Academic: 'Academic', Award: 'Awards' };
/** On the card when there is no picture. */
const DRAWINGS = { Certificate: 'certificate', Academic: 'cap', Award: 'medal' } as const;

const isDocument = (file: string) => /\.(pdf|docx)$/i.test(file);

/** The small line under the title. */
const Facts = ({ of: { result, issuer, date } }: { of: Achievement }) => (
  <p className="soft facts">
    {result && <span className="result">{result}</span>}
    {issuer && <span>{issuer}</span>}
    {date && <span>{month(date)}</span>}
  </p>
);

/** The proof beside its details. A picture is shown large. */
function Proof({ of: credential, image }: { of: Achievement; image: Maybe }) {
  const { title, kind, description } = credential;
  const details: [label: string, value: Maybe | undefined][] = [
    ['Result', credential.result],
    ['Issued by', credential.issuer],
    ['Date', month(credential.date)],
    ['Credential ID', credential.credentialId],
  ];
  const filled = details.filter(([, value]) => value);
  return (
    <div className="proof">
      {image && (
        <a className="paper-proof" href={image} target="_blank" rel="noopener">
          <img src={image} alt={`${kind}: ${title}`} decoding="async" />
        </a>
      )}
      <div>
        {filled.length > 0 && (
          <dl className="key rows">
            {filled.map(([label, value]) => (
              <Row key={label} label={label}>
                {value}
              </Row>
            ))}
          </dl>
        )}
        {description && (
          <div className="written">
            <Markdown text={description} />
          </div>
        )}
      </div>
    </div>
  );
}

function toItem(credential: Achievement): LibraryItem {
  const { id, kind, title, file, link, result, issuer, date } = credential;
  const image = file && !isDocument(file) ? file : null;
  return {
    id,
    kind,
    title,
    cover: image,
    drawing: DRAWINGS[kind],
    facts: (result || issuer || date) && <Facts of={credential} />,
    says: beginning(credential.description),
    tags: credential.tags ?? [],
    invitation: file ? 'View certificate' : 'See details',
    page: <Proof of={credential} image={image} />,
    links: (link || file) && (
      <>
        {link && <Out href={link}>Verify at {hostOf(link)}</Out>}
        {file && <Out href={file}>{image ? 'Open full size' : 'Open the certificate'}</Out>}
      </>
    ),
  };
}

export function Credentials({ head, onOpen }: SectionProps) {
  if (!achievements.length) {
    return (
      <Empty head={head} onOpen={onOpen}>
        No credentials yet.
      </Empty>
    );
  }
  return <Library head={head} filters={FILTERS} items={achievements.map(toItem)} />;
}
