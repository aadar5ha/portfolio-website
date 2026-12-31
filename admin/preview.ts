/** The real website, showing the saved draft. Only reachable with a session. */
import { publicContent } from '../cms/content';
import type { State } from './api';
import { fileUrl } from './api';

const r = await fetch('/api/state');
if (r.ok) {
  const { draft } = (await r.json()) as State;
  const text = JSON.stringify(publicContent(draft)).replace(
    /"((?:uploads|projects)\/[^"]+\.[a-z]+)"/g,
    (_, f: string) => JSON.stringify(fileUrl(f)),
  );
  (globalThis as { portfolioDraft?: unknown }).portfolioDraft = JSON.parse(text);
  await import('../src/main');
} else document.getElementById('root')!.textContent = 'Sign in to the dashboard to see the draft.';
