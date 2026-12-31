import deployed from '../../content/site.json';
import { canonical, clean, filesIn } from '../../cms/content.ts';
import { callback, guard, login, logout, rightPlace } from '../../cms/server/auth.ts';
import { json, Refusal, type Env } from '../../cms/server/env.ts';
import { allFiles, serve, upload } from '../../cms/server/files.ts';
import { current, deployment, fromGithub, publish, sendFile } from '../../cms/server/publish.ts';

/** Every address under /api. Sign-in is open; everything else goes through guard() first. */
interface Draft {
  version: number;
  json: string;
  at: number;
}
const readDraft = (env: Env) =>
  env.DB.prepare('SELECT version, json, at FROM draft WHERE id = 1').first<Draft>();
const MAX = 600_000;
const KEEP = 30;

/** What the draft is compared with: the content the website was last given. */
const base = async (env: Env) => (await current(env, deployed)).content;
/** The saved draft, with any newer edits from the repository merged in. The draft as it was stays under Earlier saves. */
async function openDraft(env: Env): Promise<Draft | null> {
  const d = await readDraft(env);
  if (!d) return null;
  const old = clean(JSON.parse(d.json));
  const now = (await current(env, deployed)).adopt(old);
  const json = canonical(now);
  if (now.edition !== old.edition)
    await env.DB.prepare('UPDATE draft SET json = ? WHERE id = 1 AND version = ?')
      .bind(json, d.version)
      .run();
  return { ...d, json };
}
async function save(env: Env, text: string, expected: number, note: string): Promise<Draft> {
  const at = Date.now();
  const done = await env.DB.prepare(
    'INSERT INTO draft (id, version, json, at) VALUES (1, 1, ?1, ?2) ON CONFLICT (id) DO UPDATE SET version = version + 1, json = ?1, at = ?2 WHERE version = ?3 RETURNING version',
  )
    .bind(text, at, expected)
    .first<{ version: number }>();
  if (!done)
    throw new Refusal(
      409,
      'This draft was changed in another tab or on another device. Reload to get the newer draft. Your unsaved text stays on this page until you do.',
      'stale',
    );
  await env.DB.batch([
    env.DB.prepare('INSERT INTO saves (json, at, note) VALUES (?, ?, ?)').bind(text, at, note),
    env.DB.prepare('DELETE FROM saves WHERE id NOT IN (SELECT id FROM saves ORDER BY id DESC LIMIT ?)').bind(
      KEEP,
    ),
  ]);
  return { version: done.version, json: text, at };
}
async function body(r: Request): Promise<Record<string, unknown>> {
  const t = await r.text();
  if (t.length > MAX) throw new Refusal(413, 'This is too much text to save at once.');
  try {
    const v = JSON.parse(t || '{}');
    if (v && typeof v === 'object') return v;
  } catch {
    /* fall through */
  }
  throw new Refusal(400, 'The request could not be read.');
}

async function route(request: Request, env: Env): Promise<Response> {
  const [a, b, c] = new URL(request.url).pathname.split('/').slice(2);
  const on = (m: string, ...p: (string | undefined)[]) =>
    request.method === m && a === p[0] && b === p[1] && c === p[2];
  if (!rightPlace(request, env)) throw new Refusal(404, 'Not found.');
  if (on('GET', 'auth', 'login')) return login(request, env);
  if (on('GET', 'auth', 'callback')) return callback(request, env);
  const me = await guard(request, env);

  if (on('POST', 'auth', 'logout'))
    return logout(request, env, new URL(request.url).searchParams.has('everywhere'));
  if (on('GET', 'state')) {
    const [d, { content: before, last }, files, status] = await Promise.all([
      openDraft(env),
      current(env, deployed),
      allFiles(env),
      deployment(env, deployed),
    ]);
    return json({
      user: me.login,
      csrf: me.csrf,
      expires: me.expires,
      draft: d ? JSON.parse(d.json) : before,
      saved: d && { version: d.version, at: d.at },
      published: before,
      publishedAt: last?.at ?? null,
      files,
      deployment: status,
      repo: env.GITHUB_REPO,
    });
  }
  if (on('PUT', 'draft')) {
    const v = await body(request);
    const text = canonical((await current(env, deployed)).adopt(clean(v.content)));
    if (text.length > MAX) throw new Refusal(413, 'This is too much text to save.');
    const d = await save(env, text, Number(v.version) || 0, 'Saved');
    return json({ draft: JSON.parse(d.json), saved: { version: d.version, at: d.at } });
  }
  if (on('POST', 'draft', 'revert')) {
    // back to what is published, or to what is on GitHub
    const v = await body(request);
    const text = canonical(v.from === 'github' ? await fromGithub(env) : await base(env));
    const d = await save(
      env,
      text,
      Number(v.version) || 0,
      v.from === 'github' ? 'Loaded from GitHub' : 'Went back to the published version',
    );
    return json({ draft: JSON.parse(d.json), saved: { version: d.version, at: d.at } });
  }
  if (on('GET', 'saves'))
    return json((await env.DB.prepare('SELECT id, at, note FROM saves ORDER BY id DESC').all()).results);
  if (on('GET', 'saves', b) && /^\d+$/.test(b ?? '')) {
    const s = await env.DB.prepare('SELECT json FROM saves WHERE id = ?')
      .bind(Number(b))
      .first<{ json: string }>();
    if (!s) throw new Refusal(404, 'That save no longer exists.');
    return json(clean(JSON.parse(s.json)));
  }

  if (on('POST', 'files')) return json(await upload(request, env), 201);
  if (on('GET', 'files', b) && b) return serve(b, env);
  if (on('DELETE', 'files', b) && b) {
    const d = await openDraft(env);
    const used = filesIn([d ? JSON.parse(d.json) : null, await base(env)]);
    if (used.includes(b))
      throw new Refusal(
        409,
        'This file is still used in your draft or on the website. Remove it there and publish first.',
      );
    await env.DB.prepare('DELETE FROM files WHERE id = ?').bind(b).run();
    await env.FILES.delete(b);
    return json({ ok: true });
  }
  if (on('POST', 'publish', 'file', c) && c) {
    await sendFile(c, env);
    return json({ ok: true });
  }
  if (on('POST', 'publish')) {
    const v = await body(request);
    const d = await openDraft(env);
    if (!d) throw new Refusal(409, 'There is no saved draft to publish.');
    if (d.version !== v.version)
      throw new Refusal(409, 'The draft changed since you reviewed it. Look at the changes again.', 'stale');
    return json(await publish(clean(JSON.parse(d.json)), deployed, v.replace === true, env));
  }
  if (on('GET', 'deployment')) return json(await deployment(env, deployed));
  if (on('POST', 'link')) {
    // is this address reachable? asked by a button in the form
    const { url } = await body(request);
    let u: URL;
    try {
      u = new URL(String(url));
    } catch {
      throw new Refusal(400, 'This is not a full address.');
    }
    if (
      u.protocol !== 'https:' ||
      u.port ||
      u.username ||
      !/^(?!.*\.(local|internal|localhost)$)[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z][a-z0-9-]+$/i.test(u.hostname)
    )
      throw new Refusal(400, 'Only public https:// addresses can be checked.');
    const r = await fetch(u.href, {
      headers: { 'user-agent': 'portfolio-dashboard link check' },
      signal: AbortSignal.timeout(8000),
    })
      .then(async (x) => {
        await x.body?.cancel();
        return x.status;
      })
      .catch(() => 0);
    return json({ status: r });
  }
  throw new Refusal(404, 'Not found.');
}

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  try {
    return await route(request, env);
  } catch (e) {
    if (e instanceof Refusal) return json({ error: e.message, code: e.code, data: e.data }, e.status);
    console.error(e);
    return json({ error: 'Something went wrong on the server. Nothing was changed. Try again.' }, 500);
  }
};
