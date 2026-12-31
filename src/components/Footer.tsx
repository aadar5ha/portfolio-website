import { contact, footer, profile } from '../data';
import { Glyph } from './Glyph';

const thisYear = new Date().getFullYear();
const years = footer.since && thisYear > footer.since ? `${footer.since}–${thisYear}` : thisYear;
const legal = [`© ${years} ${footer.handle ?? profile.fullName}.`, footer.rights, footer.notice];

export const Footer = ({ onTop }: { onTop: () => void }) => (
  <footer className="footer">
    <div>
      <p className="footer-name">{profile.displayName}</p>
      {footer.tagline && <p>{footer.tagline}</p>}
    </div>
    {contact.links.length > 0 && (
      <nav aria-label="Links">
        <ul>
          {contact.links.map((link) => (
            <li key={link.id}>
              <a href={link.url!} target="_blank" rel="noopener noreferrer">
                {link.label}
                <Glyph name="outside" />
              </a>
            </li>
          ))}
        </ul>
      </nav>
    )}
    <p className="legal">{legal.filter(Boolean).join(' ')}</p>
    <button type="button" onClick={onTop}>
      Back to top
      <Glyph name="up" />
    </button>
  </footer>
);
