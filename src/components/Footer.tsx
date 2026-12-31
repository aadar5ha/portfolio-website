import { contact, footer, profile } from '../data';

const now = new Date().getFullYear();
const years = footer.since && now > footer.since ? `${footer.since}–${now}` : now;

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path d={d} />
  </svg>
);

export const Footer = ({ onTop }: { onTop: () => void }) => (
  <footer className="footer">
    <div>
      <p className="footer-name">{profile.displayName}</p>
      {footer.tagline && <p>{footer.tagline}</p>}
    </div>
    {contact.links.length > 0 && (
      <nav aria-label="Links">
        <ul>
          {contact.links.map((l) => (
            <li key={l.id}>
              <a href={l.url!} target="_blank" rel="noopener noreferrer">
                {l.label}
                <Arrow d="M6 14 14 6M7 6h7v7" />
              </a>
            </li>
          ))}
        </ul>
      </nav>
    )}
    <p className="legal">
      ©{' '}
      {[`${years} ${footer.handle ?? profile.fullName}.`, footer.rights, footer.notice]
        .filter(Boolean)
        .join(' ')}
    </p>
    <button type="button" onClick={onTop}>
      Back to top
      <Arrow d="M10 16V4M5 9l5-5 5 5" />
    </button>
  </footer>
);
