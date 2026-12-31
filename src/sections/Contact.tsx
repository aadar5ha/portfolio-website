import { useState } from 'react';
import { contact } from '../data';
import { Out, Row, type SectionProps } from './shared';

/** For visitors whose browser has no email program behind `mailto:`. */
function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return; // not allowed here; the address itself is still on the page
    }
    setDone(true);
    setTimeout(() => setDone(false), 2000);
  };
  return (
    <button type="button" className="link" onClick={copy}>
      <span aria-live="polite">{done ? 'Copied' : 'Copy address'}</span>
    </button>
  );
}

function Email({ address }: { address: string }) {
  return (
    <div className="key mail">
      <h3>Email</h3>
      <a className="address" href={`mailto:${address}`}>
        {address}
      </a>
      <p className="links">
        <a className="link" href={`mailto:${address}`}>
          Write an email
        </a>
        <CopyButton text={address} />
      </p>
      {contact.topics.length > 0 && (
        <>
          <h4>Start an email about</h4>
          <p className="links">
            {contact.topics.map((topic) => (
              <a key={topic} className="link" href={`mailto:${address}?subject=${encodeURIComponent(topic)}`}>
                {topic}
              </a>
            ))}
          </p>
        </>
      )}
    </div>
  );
}

/** "github.com/name" instead of the whole address. */
const short = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

export function Contact({ head }: SectionProps) {
  const { email, invitation, links } = contact;
  if (!email && !links.length) {
    return (
      <section className="pane">
        {head}
        <p>Contact details are not listed yet.</p>
      </section>
    );
  }
  return (
    <div className="panes">
      <section className="pane">
        {head}
        {invitation && (
          <div className="lead">
            <p>{invitation}</p>
          </div>
        )}
        {email && <Email address={email} />}
      </section>
      {links.length > 0 && (
        <section className="pane">
          <div className="head">
            <h3>Links</h3>
          </div>
          <dl className="rows stacked">
            {links.map((link) => (
              <Row key={link.id} label={link.label}>
                <Out href={link.url!}>{short(link.url!)}</Out>
              </Row>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
