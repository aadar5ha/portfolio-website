/* Builds the site with its own sample content, so your real content never affects a test, and starts it with Cloudflare's own local runtime, an empty database and the stand-in GitHub. Used by the tests. */
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, cpSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fakeGithub } from './fake-github.mjs';
const root = new URL('..', import.meta.url).pathname;
export async function start(port, extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'portfolio-test-'));
  const gh = fakeGithub(port + 1);
  const site = `http://localhost:${port}`;
  for (const d of [
    'admin',
    'cms',
    'functions',
    'public',
    'src',
    'index.html',
    'package.json',
    'tsconfig.json',
    'vite.config.ts',
  ])
    cpSync(join(root, d), join(dir, d), { recursive: true });
  cpSync(join(root, 'tests/sample-content.json'), join(dir, 'content/site.json'));
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'));
  execFileSync(
    process.execPath,
    [join(root, 'node_modules/vite/bin/vite.js'), 'build', '--logLevel', 'error'],
    { cwd: dir, stdio: ['ignore', 'ignore', 'inherit'] },
  );
  const vars = {
    SITE_URL: site,
    GITHUB_CLIENT_ID: 'id',
    GITHUB_CLIENT_SECRET: 'test-secret',
    ADMIN_GITHUB_ID: '4242',
    GITHUB_TOKEN: 'publish-key',
    GITHUB_REPO: 'me/site',
    TEST_GITHUB: `http://localhost:${port + 1}`,
    ...extra,
  };
  writeFileSync(
    join(dir, '.dev.vars'),
    Object.entries(vars)
      .filter(([, v]) => v !== null)
      .map(([k, v]) => `${k}=${v}`)
      .join('\n'),
  );
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
  const child = spawn(
    join(root, 'node_modules/.bin/wrangler'),
    [
      'pages',
      'dev',
      'dist',
      '--port',
      String(port),
      '--ip',
      '127.0.0.1',
      '--inspector-port',
      String(port + 2),
      '--d1',
      'DB=test',
      '--kv',
      'FILES',
      '--compatibility-date',
      '2026-11-01',
    ],
    { cwd: dir, env: { ...env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, detached: true },
  );
  let out = '';
  child.stdout.on('data', (d) => {
    out += d;
  });
  child.stderr.on('data', (d) => {
    out += d;
  });
  for (let i = 0; ; i++) {
    try {
      if ((await fetch(site)).ok) break;
    } catch {
      /* not yet */
    }
    if (i > 80) throw new Error(`The local server did not start:\n${out}`);
    await new Promise((r) => setTimeout(r, 400));
  }
  return {
    site,
    gh,
    dir,
    output: () => out,
    stop: () => {
      try {
        process.kill(-child.pid);
      } catch {
        /* already gone */
      }
      gh.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
