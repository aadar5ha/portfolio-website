import { contact, footer, profile } from '../data';

const now = new Date().getFullYear(), years = footer.since && now > footer.since ? `${footer.since}–${now}` : now;
const links = contact.links;

export const Footer = ({ onTop }: { onTop: () => void }) => (
  <footer className="footer">
    <div className="footer-main">
      <div><p className="footer-name">{profile.displayName}</p>{footer.tagline && <p>{footer.tagline}</p>}</div>
      {links.length > 0 && <nav aria-label="Links"><ul className="footer-links">
        {links.map((l) => <li key={l.id}><a href={l.url!} target="_blank" rel="noopener noreferrer">{l.label} ↗</a></li>)}
      </ul></nav>}
    </div>
    <div className="footer-legal"><p>© {[`${years} ${footer.handle ?? profile.fullName}.`, footer.rights, footer.notice].filter(Boolean).join(' ')}</p><button type="button" onClick={onTop}>Back to top ↑</button></div>
  </footer>
);
