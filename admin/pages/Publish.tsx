import { useState } from 'react';
import { changes, filesIn, problems, publicContent, type Change } from '../../cms/content';
import { COLLECTIONS, type CollectionKey } from '../../cms/schema';
import { api, ApiError, fileUrl } from '../api';
import { useStore } from '../store';
import { Confirm } from '../ui';
import { Head } from './shared';
import { Status } from './Status';

const PAGE = (p: string) =>
  ({ profile: 'Profile', contact: 'Contact', map: 'Map', settings: 'Settings', cv: 'CV / Resume' })[p] ??
  COLLECTIONS[p as CollectionKey]?.label ??
  p;
const Changes = ({ list: l }: { list: Change[] }) => (
  <ul className="changes">
    {l.map((c, i) => (
      <li key={i}>
        <span className={`mark ${c.kind}`}>{c.kind}</span>
        <a href={`#/${c.page}`}>{PAGE(c.page)}</a>
        <span>{c.what}</span>
      </li>
    ))}
  </ul>
);
export function PublishPage() {
  const s = useStore();
  const { state, dirty, pending, busy, content } = s;
  const [ask, setAsk] = useState<'publish' | 'replace' | 'revert' | 'github' | null>(null);
  const [step, setStep] = useState('');
  const [conflict, setConflict] = useState('');
  const bad = problems(content);
  const before = publicContent(state.published);
  const after = publicContent(state.draft);
  const was = filesIn(before);
  const now = filesIn(after);
  const appear = now.filter((f) => !was.includes(f));
  const leave = was.filter((f) => !now.includes(f));
  const name = (id: string) => state.files.find((f) => f.id === id)?.name ?? id;
  const visible = changes(before, after).length;
  const publish = async (replace: boolean) => {
    setAsk(null);
    setConflict('');
    try {
      for (const [i, f] of now.entries()) {
        if (!state.files.some((x) => x.id === f)) continue;
        setStep(`Sending file ${i + 1} of ${now.length} to GitHub…`);
        await api('POST', `publish/file/${f}`);
      }
      setStep('Saving the new version on GitHub…');
      const r = await api<{ unchanged: boolean }>('POST', 'publish', {
        version: state.saved?.version,
        replace,
      });
      await s.reload();
      s.tell({
        kind: 'good',
        text: r.unchanged
          ? 'The website already had this content.'
          : 'Published to GitHub. Waiting for Cloudflare to put it online.',
      });
    } catch (e) {
      const x = e as ApiError;
      if (x.code === 'conflict') setConflict(x.message);
      else {
        s.tell({ kind: 'bad', text: x.message });
        if (x.code === 'stale') void 0;
      }
    } finally {
      setStep('');
    }
  };
  return (
    <>
      <Head title="Publish changes">Saving keeps a private draft. Publishing puts it on the website.</Head>
      <Status d={state.deployment} />
      {dirty && (
        <div className="note warn">
          <p>You have unsaved edits. Save them first, or they will not be part of this.</p>
          <button type="button" className="main" disabled={busy} onClick={() => void s.save()}>
            Save draft
          </button>
        </div>
      )}
      {conflict && (
        <div className="note warn" role="alert">
          <p>{conflict} Choose which version to keep.</p>
          <div className="actions">
            <button type="button" className="plain" onClick={() => setAsk('github')}>
              Load GitHub’s version into my draft
            </button>
            <button type="button" className="danger" onClick={() => setAsk('replace')}>
              Publish my draft over it
            </button>
          </div>
        </div>
      )}
      {bad.length > 0 && (
        <section>
          <h2>To fix first</h2>
          <ul className="changes">
            {bad.map((p, i) => (
              <li key={i}>
                <a href={`#/${p.page}${p.id ? `/${p.id}` : ''}`}>{p.where}</a>
                <span>{p.message}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2>
          {pending.length
            ? `${pending.length} ${pending.length === 1 ? 'change' : 'changes'} in your draft`
            : 'No changes to publish'}
        </h2>
        <Changes list={pending} />
        {appear.length > 0 && (
          <div className="note">
            <p>
              <b>These files will become public.</b> Anyone will be able to open them, and a public GitHub
              repository keeps old copies even after you remove a file.
            </p>
            <ul>
              {appear.map((f) => (
                <li key={f}>
                  <a href={fileUrl(`uploads/${f}`)} target="_blank" rel="noopener">
                    {name(f)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        {leave.length > 0 && (
          <div className="note">
            <p>These files will leave the website: {leave.map(name).join(', ')}</p>
          </div>
        )}
      </section>
      <div className="actions">
        {pending.length > 0 && (
          <>
            <button
              type="button"
              className="main"
              disabled={busy || dirty || !!bad.length || !!step || !state.saved}
              onClick={() => setAsk('publish')}
            >
              Publish…
            </button>
            <a className="plain" href="#/preview">
              Preview first
            </a>
            <button
              type="button"
              className="plain"
              disabled={busy || !!step}
              onClick={() => setAsk('revert')}
            >
              Discard draft…
            </button>
          </>
        )}
      </div>
      {step && (
        <p role="status" className="soft">
          {step}
        </p>
      )}
      {ask === 'publish' && (
        <Confirm
          title="Publish to your website?"
          yes="Publish"
          onNo={() => setAsk(null)}
          onYes={() => void publish(false)}
        >
          <p>
            {visible
              ? `${visible} ${visible === 1 ? 'change' : 'changes'} will become public${appear.length ? `, including ${appear.length === 1 ? '1 file' : `${appear.length} files`}` : ''}.`
              : 'Only hidden entries changed, so visitors will see no difference.'}
          </p>
        </Confirm>
      )}
      {ask === 'replace' && (
        <Confirm
          title="Replace the version on GitHub?"
          yes="Replace it"
          danger
          onNo={() => setAsk(null)}
          onYes={() => void publish(true)}
        >
          <p>
            The edits made on GitHub will no longer show on the website. GitHub keeps them in the repository’s
            history.
          </p>
        </Confirm>
      )}
      {ask === 'revert' && (
        <Confirm
          title="Discard your draft?"
          yes="Discard"
          danger
          onNo={() => setAsk(null)}
          onYes={() => {
            setAsk(null);
            void s.revert('published');
          }}
        >
          <p>
            Your draft goes back to the last published version. You can still find it under Settings → Earlier
            saves.
          </p>
        </Confirm>
      )}
      {ask === 'github' && (
        <Confirm
          title="Load GitHub’s version?"
          yes="Load it"
          danger
          onNo={() => setAsk(null)}
          onYes={() => {
            setAsk(null);
            setConflict('');
            void s.revert('github');
          }}
        >
          <p>
            It replaces your draft. Hidden entries are not stored on GitHub, so they will leave the draft. You
            can still find your draft under Settings → Earlier saves.
          </p>
        </Confirm>
      )}
    </>
  );
}
