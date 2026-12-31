import { contact, footer, profile } from '../data';

const now = new Date().getFullYear(), years = footer.since && now > footer.since ? `${footer.since}–${now}` : now;

export const Footer = ({ onTop }: { onTop: () => void }) => (
  <footer className="footer">
    <div><p className="footer-name">{profile.displayName}</p>{footer.tagline && <p>{footer.tagline}</p>}</div>
    {contact.links.length > 0 && <nav aria-label="Links"><ul>{contact.links.map((l) => <li key={l.id}><a href={l.url!} target="_blank" rel="noopener noreferrer">{l.label} ↗</a></li>)}</ul></nav>}
    <p className="legal">© {[`${years} ${footer.handle ?? profile.fullName}.`, footer.rights, footer.notice].filter(Boolean).join(' ')}</p>
    <button type="button" onClick={onTop}>Back to top ↑</button>
  </footer>
);
