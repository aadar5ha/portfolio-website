import { useState } from 'react';
import { useStore } from '../store';
import { Head } from './shared';

export function PreviewPage() {
  const { dirty, save, busy, state } = useStore();
  const [phone, setPhone] = useState(false);
  return (
    <>
      <Head title="Preview website">The real website with your saved draft. Only you can see this.</Head>
      <div className="actions">
        {dirty && (
          <button type="button" className="main" disabled={busy} onClick={() => void save()}>
            Save draft to preview your edits
          </button>
        )}
        <div className="pick" role="group" aria-label="Screen size">
          <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}>
            Computer
          </button>
          <button type="button" aria-pressed={phone} onClick={() => setPhone(true)}>
            Phone
          </button>
        </div>
        <a className="plain" href="/admin/preview" target="_blank" rel="noopener">
          Open in a new tab
        </a>
      </div>
      <div className={`preview${phone ? ' phone' : ''}`}>
        <iframe key={state.saved?.version ?? 0} src="/admin/preview" title="Draft preview" />
      </div>
    </>
  );
}
