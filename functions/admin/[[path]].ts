import pages from '../../cms/server/pages.generated.json';
import { rightPlace, session } from '../../cms/server/auth.ts';
import { missing, type Env } from '../../cms/server/env.ts';
import { signInPage } from '../../cms/server/sign-in-page.ts';

/** /admin: the sign-in page for everyone, the dashboard only with a valid session. */
const POLICY =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' blob: data:; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'self'";
const secure = (r: Response) => {
  const h = new Headers(r.headers);
  for (const [k, v] of Object.entries({
    'content-security-policy': POLICY,
    'cache-control': 'no-store',
    'x-robots-tag': 'noindex, nofollow',
    'referrer-policy': 'same-origin',
    'x-content-type-options': 'nosniff',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  }))
    h.set(k, v);
  return new Response(r.body, { status: r.status, headers: h });
};

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
  if (url.pathname === '/admin') return Response.redirect(`${url.origin}/admin/${url.search}`, 302);
  if (env.SITE_URL && !rightPlace(request, env))
    return secure(
      new Response(signInPage('place'), {
        status: 404,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      }),
    );
  if (!(await session(request, env)))
    return secure(
      new Response(signInPage(missing(env).length ? 'setup' : url.searchParams.get('problem')), {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      }),
    );
  if (path !== '/admin' && path !== '/admin/preview') return Response.redirect(`${url.origin}/admin/`, 302);
  return secure(
    new Response(path === '/admin' ? pages.dashboard : pages.preview, {
      headers: { 'content-type': 'text/html; charset=utf-8' },
    }),
  );
};
