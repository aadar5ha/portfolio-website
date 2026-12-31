const REASONS: Record<string, string> = {
  setup: 'The dashboard is not set up yet. Follow docs/SETUP.md in the project, then load this page again.',
  slow: 'Too many attempts. Wait 15 minutes, then try again.',
  login: 'GitHub did not complete the sign-in. Try again.',
  account: 'This GitHub account is not allowed here.',
  place: 'The dashboard is only available on the main website.',
};
/** Plain HTML with no scripts. Only the fixed sentences above can appear in it. */
export const signInPage = (problem: string | null) => {
  const why = problem && Object.hasOwn(REASONS, problem) ? REASONS[problem] : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Sign in</title><link rel="icon" href="/favicon.png"><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;color-scheme:dark;background:#0b1317;color:#e4ece7;font:16px/1.55 Cabin,"Gill Sans","Segoe UI",sans-serif}
main{width:min(400px,100%);background:#111c21;border:1px solid #26373d;border-radius:14px;padding:36px 34px;position:relative;overflow:hidden}
svg{position:absolute;right:-20px;top:-20px;width:220px;fill:none;stroke:#4fe3b0;stroke-width:1.2;opacity:.35;pointer-events:none}h1{font-size:25px;line-height:1.2;margin:0 0 8px;font-weight:600}p{margin:0 0 22px;color:#a0b1af}
a.go{display:flex;justify-content:center;padding:13px 18px;border-radius:9px;background:#4fe3b0;color:#08231b;text-decoration:none;font-weight:600}a.go:hover{background:#8af0cc}a:focus-visible{outline:3px solid #8af0cc;outline-offset:3px}.why{background:#3a211b;color:#f7b5a3;border-radius:9px;padding:11px 14px;margin-bottom:18px}.home{display:inline-block;margin-top:18px;color:#a0b1af}
</style></head><body><main><svg viewBox="0 0 220 220" aria-hidden="true"><path d="M40 0c-6 50 30 60 52 84s30 56 128 50M80 0c0 40 24 46 42 64s30 36 98 32M118 0c2 26 18 30 32 42s28 20 70 18"/></svg><h1>Portfolio dashboard</h1><p>This area is private.</p>${why ? `<p class="why" role="alert">${why}</p>` : ''}${problem === 'setup' || problem === 'place' ? '' : '<a class="go" href="/api/auth/login">Sign in with GitHub</a>'}<a class="home" href="/">Back to the website</a></main></body></html>`;
};
