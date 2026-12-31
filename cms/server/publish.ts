import { canonical, clean, filesIn, fingerprint, merge, problems, publicContent } from '../content.ts';
import type { Content } from '../schema.ts';
import { hosts, Refusal, type Env } from './env.ts';
import { base64 } from './files.ts';

const FILE = 'content/site.json';
const FOLDER = 'public/uploads';
const branch = (env: Env) => env.GITHUB_BRANCH || 'main';
/** One call to this repository, made by the server. The token never reaches the browser. */
async function github<T>(
  env: Env,
  path: string,
  body?: unknown,
  method = body ? 'POST' : 'GET',
): Promise<{ status: number; data: T }> {
  const r = await fetch(`${hosts(env).api}/repos/${env.GITHUB_REPO}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${env.GITHUB_TOKEN}`,
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      'user-agent': 'portfolio-dashboard',
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  if (r.status === 401)
    throw new Refusal(
      502,
      'GitHub refused the publishing key. It may have expired: make a new one and update GITHUB_TOKEN in Cloudflare. Your draft is safe.',
      'github-key',
    );
  if (r.status === 403 || r.status === 429)
    throw new Refusal(
      502,
      'GitHub did not allow this. Check that the publishing key can write “Contents” in the repository, or wait a few minutes if you published many times. Your draft is safe.',
      'github-permission',
    );
  if (r.status >= 500)
    throw new Refusal(
      502,
      'GitHub is not answering properly right now. Try again in a few minutes. Your draft is safe.',
      'github-down',
    );
  return { status: r.status, data: (await r.json().catch(() => null)) as T };
}
const ok = <T>(r: { status: number; data: T }, what: string): T => {
  if (r.status >= 300)
    throw new Refusal(
      502,
      `GitHub could not ${what} (code ${r.status}). Nothing was published. Your draft is safe.`,
      'github',
    );
  return r.data;
};

export interface Published {
  id: number;
  sha: string;
  print: string;
  json: string;
  at: number;
}
/**
 * What the website was last given, by this dashboard or by an edit in the repository, whichever is newer (see `edition`).
 * `adopt` brings a draft up to that point: the repository's edits come in, and unpublished and hidden work stays.
 */
export async function current(
  env: Env,
  deployed: unknown,
): Promise<{ last: Published | null; content: Content; print: string; adopt: (c: Content) => Content }> {
  const ship = clean(deployed);
  const last = await env.DB.prepare('SELECT * FROM publishes ORDER BY id DESC LIMIT 1').first<Published>();
  const before = last ? clean(JSON.parse(last.json)) : ship;
  const newer = ship.edition > before.edition;
  const edition = Math.max(ship.edition, before.edition);
  const adopt = (c: Content) =>
    newer && c.edition < ship.edition
      ? { ...merge(publicContent(before), c, ship), edition }
      : { ...c, edition };
  const content = adopt(before);
  // The fingerprint is worked out from the content each time, so it stays right when the shape of the content changes.
  return { last, content, print: await fingerprint(publicContent(content)), adopt };
}

/** The content on GitHub right now. */
async function remote(env: Env, ref: string): Promise<Content> {
  const r = await github<{ content?: string }>(env, `/contents/${FILE}?ref=${ref}`);
  if (r.status === 404 || !r.data?.content)
    throw new Refusal(
      409,
      `The repository has no ${FILE} yet. Upload the website's source code to GitHub first (docs/SETUP.md, step 1).`,
      'setup',
    );
  try {
    return clean(
      JSON.parse(
        new TextDecoder().decode(
          Uint8Array.from(atob(r.data.content.replace(/\s/g, '')), (c) => c.charCodeAt(0)),
        ),
      ),
    );
  } catch {
    throw new Refusal(
      409,
      `${FILE} on GitHub is not valid JSON. Repair it there, or publish again and choose to replace it.`,
      'conflict',
    );
  }
}
const head = async (env: Env) =>
  ok(await github<{ object: { sha: string } }>(env, `/git/ref/heads/${branch(env)}`), 'find the branch')
    .object.sha;
export const fromGithub = async (env: Env) => remote(env, await head(env));

/** Hands one uploaded file to GitHub ahead of publishing. Each file has its own request, so large files never add up. */
export async function sendFile(id: string, env: Env): Promise<void> {
  const f = await env.DB.prepare('SELECT blob FROM files WHERE id = ?')
    .bind(id)
    .first<{ blob: string | null }>();
  if (!f) throw new Refusal(404, 'An uploaded file is missing. Upload it again.');
  if (f.blob) return;
  const data = await env.FILES.get(id, 'arrayBuffer');
  if (!data) throw new Refusal(404, 'An uploaded file is missing. Upload it again.');
  const blob = ok(
    await github<{ sha: string }>(
      env,
      '/git/blobs',
      `{"encoding":"base64","content":"${base64(new Uint8Array(data))}"}`,
    ),
    'store a file',
  );
  await env.DB.prepare('UPDATE files SET blob = ? WHERE id = ?').bind(blob.sha, id).run();
}

export async function publish(
  draft: Content,
  deployed: unknown,
  replace: boolean,
  env: Env,
): Promise<{ sha: string; unchanged: boolean }> {
  const bad = problems(draft);
  if (bad.length) throw new Refusal(422, 'Some entries need attention before publishing.', 'problems', bad);
  const content = publicContent(draft);
  const print = await fingerprint(content);
  const { last, print: known } = await current(env, deployed);
  const parent = await head(env);
  // Someone may have edited the file on GitHub by hand. Never overwrite that without asking.
  let there: string | null = null;
  try {
    there = await fingerprint(await remote(env, parent));
  } catch (e) {
    if (!(replace && e instanceof Refusal && e.code === 'conflict')) throw e;
  }
  if (!replace && there !== print && there !== known)
    throw new Refusal(
      409,
      'The content on GitHub was changed outside this dashboard since your last publish.',
      'conflict',
    );
  const record = (sha: string) =>
    env.DB.prepare('INSERT INTO publishes (sha, print, json, at) VALUES (?, ?, ?, ?)')
      .bind(sha, print, canonical(draft), Date.now())
      .run();
  if (there === print) {
    await record(last?.sha ?? parent);
    return { sha: parent, unchanged: true };
  }

  const wanted = filesIn(content);
  const rows = new Map(
    (
      await env.DB.prepare('SELECT id, blob FROM files').all<{ id: string; blob: string | null }>()
    ).results.map((f) => [f.id, f.blob]),
  );
  const listed = await github<{ name: string; type: string }[]>(env, `/contents/${FOLDER}?ref=${parent}`);
  const present = listed.status === 200 && Array.isArray(listed.data) ? listed.data.map((x) => x.name) : [];
  const tree: object[] = [
    { path: FILE, mode: '100644', type: 'blob', content: `${JSON.stringify(content, null, 2)}\n` },
  ];
  for (const id of wanted) {
    if (present.includes(id)) continue;
    const sha = rows.get(id);
    if (!sha)
      throw new Refusal(409, `The file “${id}” has not been sent yet. Try publishing again.`, 'files');
    tree.push({ path: `${FOLDER}/${id}`, mode: '100644', type: 'blob', sha });
  }
  for (const name of present)
    if (/^[0-9a-f]{12}-/.test(name) && !wanted.includes(name))
      tree.push({ path: `${FOLDER}/${name}`, mode: '100644', type: 'blob', sha: null });
  const base = ok(
    await github<{ tree: { sha: string } }>(env, `/git/commits/${parent}`),
    'read the last version',
  ).tree.sha;
  const made = ok(
    await github<{ sha: string }>(env, '/git/trees', { base_tree: base, tree }),
    'prepare the files',
  );
  const commit = ok(
    await github<{ sha: string }>(env, '/git/commits', {
      message: 'Update portfolio content',
      tree: made.sha,
      parents: [parent],
    }),
    'save the new version',
  );
  const moved = await github(
    env,
    `/git/refs/heads/${branch(env)}`,
    { sha: commit.sha, force: false },
    'PATCH',
  );
  if (moved.status >= 300)
    throw new Refusal(409, 'GitHub changed while publishing. Nothing was published. Try again.', 'moved');
  await record(commit.sha);
  return { sha: commit.sha, unchanged: false };
}

export type Deployment = {
  state: 'none' | 'live' | 'pending' | 'failed' | 'unknown';
  at?: number;
  sha?: string;
  detail?: string;
};
/** "Live" is only said when the running website itself carries the published content's fingerprint. */
export async function deployment(env: Env, deployed: unknown): Promise<Deployment> {
  const { last, print } = await current(env, deployed);
  if (!last) return { state: 'none' };
  const base = { at: last.at, sha: last.sha };
  const v = await env.ASSETS.fetch(new URL('/version.json', env.SITE_URL))
    .then((r) => (r.ok ? (r.json() as Promise<{ content: string }>) : null))
    .catch(() => null);
  if (v?.content === print) return { ...base, state: 'live' };
  if (env.CF_API_TOKEN && env.CF_ACCOUNT_ID && env.CF_PAGES_PROJECT) {
    type D = {
      latest_stage?: { name: string; status: string };
      deployment_trigger?: { metadata?: { commit_hash?: string } };
    };
    const r = await fetch(
      `${hosts(env).cloudflare}/accounts/${env.CF_ACCOUNT_ID}/pages/projects/${env.CF_PAGES_PROJECT}/deployments?env=production`,
      { headers: { authorization: `Bearer ${env.CF_API_TOKEN}` } },
    )
      .then((x) => (x.ok ? (x.json() as Promise<{ result: D[] }>) : null))
      .catch(() => null);
    const d = r?.result?.find((x) => x.deployment_trigger?.metadata?.commit_hash === last.sha)?.latest_stage;
    if (d?.status === 'failure' || d?.status === 'canceled')
      return { ...base, state: 'failed', detail: `Cloudflare stopped at the “${d.name}” step.` };
    if (d) return { ...base, state: 'pending', detail: `Cloudflare is at the “${d.name}” step.` };
  }
  return Date.now() - last.at < 10 * 60_000
    ? { ...base, state: 'pending' }
    : {
        ...base,
        state: 'unknown',
        detail:
          'The website still shows older content after 10 minutes. Open Cloudflare Pages → Deployments to see why.',
      };
}
