import { hosts, json, missing, prepare, Refusal, type Env } from './env.ts';

/**
 * Sign-in with GitHub. There is no password in this project: GitHub checks who you are (including two-factor),
 * then one numeric account id is allowed in. The GitHub login token is thrown away at once and has no permissions.
 */
const HOURS = 12;
const SESSION = '__Host-portfolio';
const STATE = '__Host-portfolio-login';
const hex = (b: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, '0')).join('');
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const b64url = (b: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(b)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const cookie = (r: Request, name: string) =>
  (r.headers.get('cookie') ?? '')
    .split(/;\s*/)
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1);
const setCookie = (name: string, value: string, age: number) =>
  `${name}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const same = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

export interface Session {
  csrf: string;
  login: string;
  expires: number;
}
/** Only a fingerprint of the session cookie is stored, so a copy of the database cannot be used to sign in. */
export async function session(r: Request, env: Env): Promise<Session | null> {
  const token = cookie(r, SESSION);
  if (!token || !/^[0-9a-f]{64}$/.test(token) || missing(env).length) return null;
  try {
    return await env.DB.prepare('SELECT csrf, login, expires FROM sessions WHERE token = ? AND expires > ?')
      .bind(await sha(token), Date.now())
      .first<Session>();
  } catch {
    return null;
  } // no tables yet
}
/** The dashboard answers only on the real website, never on preview copies of it. */
export const rightPlace = (r: Request, env: Env) =>
  !!env.SITE_URL && new URL(r.url).origin === new URL(env.SITE_URL).origin;

/** Every change needs a session, the right origin and a token that only our own page can read (protection against forged requests). */
export async function guard(r: Request, env: Env): Promise<Session> {
  const s = await session(r, env);
  if (!s) throw new Refusal(401, 'Your session has ended. Sign in again.', 'signed-out');
  if (r.method !== 'GET') {
    if (
      r.headers.get('origin') !== new URL(env.SITE_URL).origin ||
      !same(r.headers.get('x-csrf') ?? '', s.csrf)
    )
      throw new Refusal(403, 'This request did not come from the dashboard.', 'forged');
  }
  return s;
}
async function limit(r: Request, env: Env) {
  const who = await sha(`${r.headers.get('cf-connecting-ip') ?? 'local'}|${env.GITHUB_CLIENT_SECRET}`);
  const since = Date.now() - 15 * 60_000;
  await env.DB.batch([
    env.DB.prepare('DELETE FROM attempts WHERE at < ?').bind(since),
    env.DB.prepare('INSERT INTO attempts (who, at) VALUES (?, ?)').bind(who, Date.now()),
  ]);
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM attempts WHERE who = ?')
    .bind(who)
    .first<{ n: number }>();
  return (n?.n ?? 0) <= 20;
}
const back = (path: string, cookies: string[] = []) => {
  const h = new Headers({ location: path, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
  cookies.forEach((c) => h.append('set-cookie', c));
  return new Response(null, { status: 302, headers: h });
};

export async function login(r: Request, env: Env): Promise<Response> {
  if (missing(env).length) return back('/admin/?problem=setup');
  await prepare(env.DB);
  if (!(await limit(r, env))) return back('/admin/?problem=slow');
  const state = random();
  const verifier = random();
  const q = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    redirect_uri: `${new URL(env.SITE_URL).origin}/api/auth/callback`,
    state,
    allow_signup: 'false',
    code_challenge: b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))),
    code_challenge_method: 'S256',
  });
  return back(`${hosts(env).web}/login/oauth/authorize?${q}`, [
    setCookie(STATE, `${state}.${verifier}`, 600),
  ]);
}

export async function callback(r: Request, env: Env): Promise<Response> {
  const forget = setCookie(STATE, '', 0);
  const fail = (why: string) => back(`/admin/?problem=${why}`, [forget]);
  if (missing(env).length) return fail('setup');
  const q = new URL(r.url).searchParams;
  const [state, verifier] = (cookie(r, STATE) ?? '').split('.');
  const code = q.get('code');
  if (!state || !verifier || !code || !same(q.get('state') ?? '', state)) return fail('login');
  if (!(await limit(r, env))) return fail('slow');
  const { web, api } = hosts(env);
  const ua = { 'user-agent': 'portfolio-dashboard', accept: 'application/json' };
  const got = await fetch(`${web}/login/oauth/access_token`, {
    method: 'POST',
    headers: { ...ua, 'content-type': 'application/json' },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      code_verifier: verifier,
      redirect_uri: `${new URL(env.SITE_URL).origin}/api/auth/callback`,
    }),
  })
    .then((x) => x.json() as Promise<{ access_token?: string }>)
    .catch(() => null);
  if (!got?.access_token) return fail('login');
  const user = await fetch(`${api}/user`, { headers: { ...ua, authorization: `Bearer ${got.access_token}` } })
    .then((x) => (x.ok ? (x.json() as Promise<{ id: number; login: string }>) : null))
    .catch(() => null);
  if (!user) return fail('login');
  if (!/^\d+$/.test(env.ADMIN_GITHUB_ID.trim()) || String(user.id) !== env.ADMIN_GITHUB_ID.trim())
    return fail('account');
  const token = random();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(Date.now()),
    env.DB.prepare('INSERT INTO sessions (token, csrf, login, expires) VALUES (?, ?, ?, ?)').bind(
      await sha(token),
      random(),
      user.login,
      Date.now() + HOURS * 3600_000,
    ),
  ]);
  return back('/admin/', [setCookie(SESSION, token, HOURS * 3600), forget]);
}
/** Ends this session, or every session on every device. */
export async function logout(r: Request, env: Env, everywhere: boolean): Promise<Response> {
  await (
    everywhere
      ? env.DB.prepare('DELETE FROM sessions')
      : env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(await sha(cookie(r, SESSION) ?? ''))
  ).run();
  return json({ ok: true }, 200, { 'set-cookie': setCookie(SESSION, '', 0) });
}
