import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/grenze/latin-500.css';
import '@fontsource/cabin/latin-400.css';
import '@fontsource/cabin/latin-600.css';
import './admin.css';
import { COLLECTIONS, type CollectionKey } from '../cms/schema';
import { api, setCsrf, type Deployment, type State } from './api';
import { CollectionPage } from './pages/Collection';
import { ContactPage } from './pages/Contact';
import { CvPage } from './pages/Cv';
import { MapPage } from './pages/Map';
import { Overview } from './pages/Overview';
import { PreviewPage } from './pages/Preview';
import { ProfilePage } from './pages/Profile';
import { PublishPage } from './pages/Publish';
import { SettingsPage } from './pages/Settings';
import { StoreProvider, useStore } from './store';
import { Confirm } from './ui';

const NAV: [path: string, label: string][] = [
  ['overview', 'Overview'],
  ['profile', 'Profile'],
  ['education', 'Education'],
  ['projects', 'Projects'],
  ['services', 'Services'],
  ['skills', 'Skills'],
  ['career', 'Experience'],
  ['achievements', 'Credentials'],
  ['writeups', 'Write-ups'],
  ['cv', 'CV / Resume'],
  ['contact', 'Contact & Social Links'],
  ['map', 'Map Navigation'],
  ['preview', 'Preview Website'],
  ['publish', 'Publish Changes'],
  ['settings', 'Settings'],
];
/** The dashboard's own look, kept in this browser. Dark until light is chosen; the website has its own setting. */
const LOOK = 'dashboard-theme';
const saved = () => {
  try {
    return localStorage.getItem(LOOK) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
};
document.documentElement.dataset.theme = saved();
const read = () => {
  const [page, id] = location.hash.replace(/^#\/?/, '').split('/');
  return { page: page || 'overview', id: id || undefined };
};

function Shell() {
  const s = useStore();
  const { state, dirty, pending, notice, issues } = s;
  const [{ page, id }, setPlace] = useState(read);
  const [menu, setMenu] = useState(false);
  const [look, setLook] = useState<'light' | 'dark'>(saved);
  const [leaving, setLeaving] = useState(false);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  useEffect(() => {
    const f = () => {
      setPlace(read());
      setMenu(false);
    };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  useEffect(() => {
    main.current!.scrollTo(0, 0);
    if (first.current) {
      first.current = false;
      return;
    }
    if (id !== 'new') main.current!.querySelector('h1')?.focus({ preventScroll: true });
  }, [page, id]);
  const { setDeployment } = s;
  const waiting = state.deployment.state === 'pending'; // only while a deployment is under way
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => {
      if (!document.hidden)
        api<Deployment>('GET', 'deployment')
          .then(setDeployment)
          .catch(() => {});
    }, 10_000);
    return () => clearInterval(t);
  }, [waiting]); // eslint-disable-line
  const turn = () => {
    const to = look === 'dark' ? 'light' : 'dark';
    setLook(to);
    document.documentElement.dataset.theme = to;
    try {
      localStorage.setItem(LOOK, to);
    } catch {
      /* it lasts until the page closes */
    }
  };
  const logout = () => {
    api('POST', 'auth/logout')
      .then(() => location.replace('/admin/'))
      .catch((e: Error) => s.tell({ kind: 'bad', text: e.message }));
  };
  const bad = new Set(issues.map((p) => p.page));
  const here = page;
  return (
    <div className="shell">
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          main.current!.focus();
        }}
      >
        Skip to the content
      </a>
      <aside data-open={menu || undefined}>
        <div className="brand">
          <svg className="lines" viewBox="0 0 220 220" aria-hidden="true">
            <path d="M40 0c-6 50 30 60 52 84s30 56 128 50M80 0c0 40 24 46 42 64s30 36 98 32M118 0c2 26 18 30 32 42s28 20 70 18" />
          </svg>
          <strong>{state.draft.profile.displayName}</strong>
          <button
            type="button"
            className="menu plain"
            aria-expanded={menu}
            aria-controls="nav"
            onClick={() => setMenu(!menu)}
          >
            Menu
          </button>
        </div>
        <nav id="nav" aria-label="Dashboard">
          <ul>
            {NAV.map(([p, l]) => (
              <li key={p}>
                <a href={`#/${p}`} aria-current={here === p ? 'page' : undefined}>
                  {l}
                  {p === 'publish' && pending.length > 0 && (
                    <span className="badge">
                      {pending.length}
                      <span className="sr"> waiting</span>
                    </span>
                  )}
                  {bad.has(p) && (
                    <span className="dot" title="Needs attention">
                      <span className="sr">, needs attention</span>
                    </span>
                  )}
                </a>
              </li>
            ))}
            <li>
              <button type="button" onClick={turn}>
                {look === 'dark' ? 'Light dashboard' : 'Dark dashboard'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => (dirty ? setLeaving(true) : logout())}>
                Logout
              </button>
            </li>
          </ul>
        </nav>
      </aside>
      <main id="main" ref={main} tabIndex={-1}>
        <div className={`page ${here}`}>
          {here === 'profile' ? (
            <ProfilePage />
          ) : here === 'cv' ? (
            <CvPage />
          ) : here === 'contact' ? (
            <ContactPage />
          ) : here === 'map' ? (
            <MapPage />
          ) : here === 'preview' ? (
            <PreviewPage />
          ) : here === 'publish' ? (
            <PublishPage />
          ) : here === 'settings' ? (
            <SettingsPage />
          ) : page in COLLECTIONS ? (
            <CollectionPage key={page} k={page as CollectionKey} id={id} />
          ) : (
            <Overview />
          )}
        </div>
      </main>
      <div className="foot">
        {s.signedOut && (
          <div className="toast bad" role="alert">
            <p>
              Your session has ended. Your edits are still on this page. Sign in again in a new tab, then come
              back.
            </p>
            <div className="actions">
              <a className="plain" href="/admin/" target="_blank" rel="noopener">
                Sign in
              </a>
              <button type="button" className="main" onClick={() => void s.resume()}>
                I have signed in
              </button>
            </div>
          </div>
        )}
        {notice && !(s.signedOut && notice.kind === 'bad') && (
          <div className={`toast ${notice.kind}`} role={notice.kind === 'bad' ? 'alert' : 'status'}>
            <p>{notice.text}</p>
            <button type="button" className="icon" aria-label="Close message" onClick={() => s.tell(null)}>
              ×
            </button>
          </div>
        )}
        {dirty && (
          <div className="savebar">
            <p>Unsaved changes</p>
            <div className="actions">
              <button type="button" className="plain" disabled={s.busy} onClick={() => setLeaving(true)}>
                Cancel changes
              </button>
              <button type="button" className="main" disabled={s.busy} onClick={() => void s.save()}>
                {s.busy ? 'Saving…' : 'Save draft'}
              </button>
            </div>
          </div>
        )}
      </div>
      {leaving && (
        <Confirm
          title="Drop your unsaved changes?"
          yes="Drop them"
          danger
          onNo={() => setLeaving(false)}
          onYes={() => {
            setLeaving(false);
            s.cancel();
          }}
        >
          <p>
            Everything since your last saved draft will be lost. To log out afterwards, choose Logout again.
          </p>
        </Confirm>
      )}
    </div>
  );
}

const root = createRoot(document.getElementById('root')!);
api<State>('GET', 'state')
  .then((s) => {
    setCsrf(s.csrf);
    root.render(
      <StrictMode>
        <StoreProvider first={s}>
          <Shell />
        </StoreProvider>
      </StrictMode>,
    );
  })
  .catch((e: Error) =>
    root.render(
      <p className="start">
        {e.message} <a href="/admin/">Load again</a>
      </p>,
    ),
  );
