import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { changes, problems, type Change, type Problem } from '../cms/content';
import type { Content } from '../cms/schema';
import {
  api,
  ApiError,
  setCsrf,
  whenSignedOut,
  type Deployment,
  type Saved,
  type State,
  type StoredFile,
} from './api';

/**
 * Three copies of the content:
 *   content    what is on screen now (may be unsaved)
 *   state.draft the draft saved on the server
 *   state.published what the website was last given
 */
interface Store {
  state: State;
  content: Content;
  dirty: boolean;
  pending: Change[];
  issues: Problem[];
  busy: boolean;
  signedOut: boolean;
  notice: Notice | null;
  edit: (change: (c: Content) => void) => void;
  save: () => Promise<boolean>;
  cancel: () => void;
  reload: () => Promise<void>;
  revert: (from: 'published' | 'github') => Promise<void>;
  replaceAll: (c: Content) => void;
  addFile: (f: StoredFile) => void;
  dropFile: (id: string) => void;
  setDeployment: (d: Deployment) => void;
  tell: (n: Notice | null) => void;
  resume: () => Promise<void>;
}
export interface Notice {
  kind: 'good' | 'bad';
  text: string;
}
const Context = createContext<Store | null>(null);
export const useStore = () => useContext(Context)!;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function StoreProvider({ first, children }: { first: State; children: ReactNode }) {
  const [state, setState] = useState(first);
  const [content, setContent] = useState(first.draft);
  const [busy, setBusy] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [notice, tell] = useState<Notice | null>(null);
  const dirty = useMemo(() => !same(content, state.draft), [content, state.draft]);
  const pending = useMemo(() => changes(state.published, state.draft), [state.published, state.draft]);
  const issues = useMemo(() => problems(content), [content]);
  useEffect(() => whenSignedOut(() => setSignedOut(true)), []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);
  useEffect(() => {
    if (notice?.kind !== 'good') return;
    const t = setTimeout(() => tell(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const run = useCallback(async (job: () => Promise<void>) => {
    setBusy(true);
    try {
      await job();
      return true;
    } catch (e) {
      tell({
        kind: 'bad',
        text: e instanceof ApiError ? e.message : 'Something went wrong. Nothing on this page was lost.',
      });
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  const take = (r: { draft: Content; saved: Saved }) => {
    setState((s) => ({ ...s, ...r }));
    setContent(r.draft);
  };
  const store: Store = {
    state,
    content,
    dirty,
    pending,
    issues,
    busy,
    signedOut,
    notice,
    tell,
    edit: (change) =>
      setContent((c) => {
        const next = structuredClone(c);
        change(next);
        return next;
      }),
    cancel: () => setContent(state.draft),
    save: () =>
      run(async () => {
        take(await api('PUT', 'draft', { content, version: state.saved?.version ?? 0 }));
        tell({ kind: 'good', text: 'Draft saved. The website has not changed.' });
      }),
    revert: async (from) => {
      await run(async () => {
        take(await api('POST', 'draft/revert', { from, version: state.saved?.version ?? 0 }));
        tell({
          kind: 'good',
          text:
            from === 'github'
              ? 'Loaded the content from GitHub into your draft.'
              : 'Your draft matches the published version again.',
        });
      });
    },
    reload: async () => {
      await run(async () => {
        const s = await api<State>('GET', 'state');
        setCsrf(s.csrf);
        setState(s);
        setContent(s.draft);
      });
    },
    /** After signing in again in another tab: a fresh key, and the text on screen stays. */
    resume: async () => {
      await run(async () => {
        const s = await api<State>('GET', 'state');
        setCsrf(s.csrf);
        setSignedOut(false);
        tell(null);
        setState((old) => ({
          ...s,
          draft: s.saved?.version === old.saved?.version ? s.draft : old.draft,
          saved: old.saved,
        }));
      });
    },
    replaceAll: (c) => setContent(c),
    addFile: (f) => setState((s) => ({ ...s, files: [f, ...s.files] })),
    dropFile: (id) => setState((s) => ({ ...s, files: s.files.filter((f) => f.id !== id) })),
    setDeployment: (deployment) => setState((s) => ({ ...s, deployment })),
  };
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
