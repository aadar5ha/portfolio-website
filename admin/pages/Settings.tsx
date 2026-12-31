import { useEffect, useState } from 'react';
import { clean, filesIn } from '../../cms/content';
import { FOOTER, LOOK, type Content } from '../../cms/schema';
import { api, fileUrl, isImage, size, when } from '../api';
import { useStore } from '../store';
import { Form } from '../fields';
import { Confirm } from '../ui';
import { Head } from './shared';

interface Backup {
  portfolio: 1;
  at: string;
  content: Content;
  files: { id: string; name: string; data: string }[];
}
const download = (name: string, text: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
const asBase64 = (b: Blob) =>
  new Promise<string>((done, no) => {
    const r = new FileReader();
    r.onload = () => done(String(r.result).split(',')[1] ?? '');
    r.onerror = no;
    r.readAsDataURL(b);
  });
export function SettingsPage() {
  const s = useStore();
  const { state, content, edit, tell } = s;
  const [saves, setSaves] = useState<{ id: number; at: number; note: string }[]>([]);
  const [busy, setBusy] = useState('');
  const [ask, setAsk] = useState<(() => void) | null>(null);
  const [everywhere, setEverywhere] = useState(false);
  useEffect(() => {
    api<typeof saves>('GET', 'saves')
      .then(setSaves)
      .catch(() => {});
  }, [state.saved?.version]);
  const used = filesIn([content, state.draft, state.published]);
  const backup = async () => {
    setBusy('Collecting your files…');
    try {
      const files: Backup['files'] = [];
      for (const f of state.files) {
        const r = await fetch(fileUrl(`uploads/${f.id}`));
        if (!r.ok) throw new Error(`${f.name} could not be read.`);
        files.push({ id: f.id, name: f.name, data: await asBase64(await r.blob()) });
      }
      download(
        `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify({
          portfolio: 1,
          at: new Date().toISOString(),
          content: state.draft,
          files,
        } satisfies Backup),
      );
      tell({
        kind: 'good',
        text: 'Backup downloaded. Keep it somewhere private: it includes hidden entries.',
      });
    } catch (e) {
      tell({ kind: 'bad', text: `No backup was made. ${(e as Error).message}` });
    }
    setBusy('');
  };
  const restore = async (file?: File) => {
    if (!file) return;
    setBusy('Restoring…');
    try {
      const b = JSON.parse(await file.text()) as Backup;
      if (b.portfolio !== 1 || !b.content) throw new Error('This is not a backup from this dashboard.');
      let text = JSON.stringify(b.content);
      for (const f of b.files) {
        if (state.files.some((x) => x.id === f.id)) continue;
        const bytes = Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0));
        const made = await api<{ id: string; name: string; type: string; size: number; at: number }>(
          'POST',
          'files',
          new Blob([bytes]),
          { 'x-filename': encodeURIComponent(f.name) },
        );
        s.addFile(made);
        text = text.replaceAll(`uploads/${f.id}`, `uploads/${made.id}`);
      }
      s.replaceAll(clean(JSON.parse(text)));
      tell({ kind: 'good', text: 'Backup loaded. Look it over, then save the draft.' });
    } catch (e) {
      tell({
        kind: 'bad',
        text: e instanceof SyntaxError ? 'This file could not be read.' : (e as Error).message,
      });
    }
    setBusy('');
  };
  return (
    <>
      <Head title="Settings" />
      <section>
        <h2>Light or dark website</h2>
        <Form
          fields={LOOK}
          value={content.look}
          onChange={(k, v) =>
            edit((c) => {
              Object.assign(c.look, { [k]: v });
            })
          }
        />
      </section>
      <section>
        <h2>Footer</h2>
        <Form
          fields={FOOTER}
          value={content.footer}
          onChange={(k, v) =>
            edit((c) => {
              Object.assign(c.footer, { [k]: v });
            })
          }
        />
      </section>
      <section>
        <h2>Backup</h2>
        <p>One file with your saved draft, hidden entries and every uploaded file. Make one now and then.</p>
        <div className="actions">
          <button type="button" className="plain" disabled={!!busy} onClick={() => void backup()}>
            Download a backup
          </button>
          <label className="upload plain">
            <input
              type="file"
              accept="application/json,.json"
              disabled={!!busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                setAsk(() => () => void restore(f));
              }}
            />
            Restore a backup…
          </label>
        </div>
        {busy && (
          <p role="status" className="soft">
            {busy}
          </p>
        )}
      </section>
      <section>
        <h2>Earlier saves</h2>
        <p>
          The last 30 drafts. Opening one replaces what is on screen; nothing is saved until you choose Save
          draft.
        </p>
        {saves.length ? (
          <ul className="rows short">
            {saves.map((v) => (
              <li key={v.id}>
                <span>
                  {when(v.at)} <span className="soft">{v.note}</span>
                </span>
                <button
                  type="button"
                  className="plain"
                  onClick={() =>
                    setAsk(() => () => {
                      api<Content>('GET', `saves/${v.id}`)
                        .then((c) => {
                          s.replaceAll(clean(c));
                          tell({ kind: 'good', text: 'Loaded. Save the draft to keep it.' });
                        })
                        .catch((e: Error) => tell({ kind: 'bad', text: e.message }));
                    })
                  }
                >
                  Open
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="soft">No saves yet.</p>
        )}
      </section>
      <section>
        <h2>Uploaded files</h2>
        {state.files.length ? (
          <ul className="rows short">
            {state.files.map((f) => (
              <li key={f.id}>
                <a href={fileUrl(`uploads/${f.id}`)} target="_blank" rel="noopener">
                  {isImage(f.id) && <img src={fileUrl(`uploads/${f.id}`)} alt="" loading="lazy" />}
                  {f.name}
                </a>
                <span className="actions">
                  <span className="soft">
                    {size(f.size)} · {used.includes(f.id) ? 'in use' : 'not used'}
                  </span>
                  {!used.includes(f.id) && (
                    <button
                      type="button"
                      className="plain"
                      onClick={() => {
                        api('DELETE', `files/${f.id}`)
                          .then(() => s.dropFile(f.id))
                          .catch((e: Error) => tell({ kind: 'bad', text: e.message }));
                      }}
                    >
                      Delete
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="soft">Nothing uploaded yet.</p>
        )}
      </section>
      <section>
        <h2>Access</h2>
        <p>
          Signed in as {state.user} until {when(state.expires)}. Publishing to {state.repo}.
        </p>
        <button type="button" className="plain" onClick={() => setEverywhere(true)}>
          Sign out on every device…
        </button>
      </section>
      {ask && (
        <Confirm
          title="Replace what is on screen?"
          yes="Replace"
          onNo={() => setAsk(null)}
          onYes={() => {
            ask();
            setAsk(null);
          }}
        >
          <p>
            {s.dirty
              ? 'You have unsaved edits. They will be lost.'
              : 'Your saved draft stays as it is until you save again.'}
          </p>
        </Confirm>
      )}
      {everywhere && (
        <Confirm
          title="Sign out everywhere?"
          yes="Sign out"
          danger
          onNo={() => setEverywhere(false)}
          onYes={() => {
            api('POST', 'auth/logout?everywhere')
              .then(() => location.replace('/admin/'))
              .catch((e: Error) => tell({ kind: 'bad', text: e.message }));
          }}
        >
          <p>
            {s.dirty
              ? 'You have unsaved edits. They will be lost.'
              : 'You will need to sign in with GitHub again.'}
          </p>
        </Confirm>
      )}
    </>
  );
}
