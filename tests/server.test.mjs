/* Sign-in, protection, drafts, files and publishing, against the real server code.  Run: npm test */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { start } from './start.mjs';
const s = await start(8788);
const { site, gh } = s;
let bad = 0;
let n = 0;
const ok = (name, pass, info = '') => {
  n++;
  if (!pass) bad++;
  console.log(`${pass ? '  ok  ' : '  FAIL'} ${name}${pass ? '' : ` -> ${JSON.stringify(info)}`}`);
};
const get = (p, o = {}) => fetch(site + p, { redirect: 'manual', ...o });
const jar = (r) =>
  r.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
async function signIn() {
  const a = await get('/api/auth/login');
  const b = await fetch(a.headers.get('location'), { redirect: 'manual' });
  const back = new URL(b.headers.get('location'));
  return { a, back, r: await get(back.pathname + back.search, { headers: { cookie: jar(a) } }) };
}
try {
  ok('unknown addresses are 404', (await get('/nothing-here')).status === 404);
  // ---- without a session
  const page = await get('/admin/');
  const html = await page.text();
  ok(
    'visitor sees only the sign-in page',
    html.includes('Sign in with GitHub') && !html.includes('main-') && !html.includes('<script'),
  );
  ok(
    'admin page headers',
    /script-src 'self'/.test(page.headers.get('content-security-policy')) &&
      page.headers.get('cache-control') === 'no-store' &&
      /noindex/.test(page.headers.get('x-robots-tag')),
  );
  for (const p of [
    '/admin/preview',
    '/admin/preview.html',
    '/admin/index.html',
    '/admin//',
    '//admin/',
    '/admin%2f',
    '/Admin/',
    '/admin/%2e/',
  ]) {
    const t = await (await get(p)).text();
    ok(`no way around: ${p}`, !/Portfolio dashboard<\/title>|Draft preview/.test(t), t.slice(0, 80));
  }
  for (const [m, p] of [
    ['GET', 'state'],
    ['PUT', 'draft'],
    ['POST', 'draft/revert'],
    ['GET', 'saves'],
    ['GET', 'saves/1'],
    ['POST', 'files'],
    ['GET', 'files/x'],
    ['DELETE', 'files/x'],
    ['POST', 'publish'],
    ['POST', 'publish/file/x'],
    ['GET', 'deployment'],
    ['POST', 'link'],
    ['POST', 'auth/logout'],
  ]) {
    const r = await get(`/api/${p}`, {
      method: m,
      body: m === 'GET' ? undefined : '{}',
      headers: { origin: site },
    });
    ok(`401 without a session: ${m} ${p}`, r.status === 401, r.status);
  }
  ok(
    'invented session refused',
    (await get('/api/state', { headers: { cookie: `__Host-portfolio=${'a'.repeat(64)}` } })).status === 401,
  );
  // ---- signing in
  const wrongState = await get('/api/auth/callback?code=x&state=y', {
    headers: { cookie: '__Host-portfolio-login=z.z' },
  });
  ok('forged sign-in refused', wrongState.headers.get('location') === '/admin/?problem=login');
  gh.userId = 999;
  const other = await signIn();
  ok(
    'another GitHub account refused',
    other.r.headers.get('location') === '/admin/?problem=account' &&
      !jar(other.r).includes('__Host-portfolio='),
  );
  gh.userId = 4242;
  const me = await signIn();
  const set = me.r.headers.getSetCookie().find((c) => c.startsWith('__Host-portfolio='));
  ok('owner signs in', me.r.headers.get('location') === '/admin/' && !!set, me.r.headers.get('location'));
  ok(
    'session cookie is HttpOnly, Secure, SameSite',
    /HttpOnly/.test(set) && /Secure/.test(set) && /SameSite=Lax/.test(set),
  );
  ok(
    'sign-in code works once',
    (await get(me.back.pathname + me.back.search, { headers: { cookie: jar(me.a) } })).headers.get(
      'location',
    ) === '/admin/?problem=login',
  );
  const cookie = set.split(';')[0];
  ok(
    'dashboard opens with a session',
    /type="module"/.test(await (await get('/admin/', { headers: { cookie } })).text()),
  );
  let state = await (await get('/api/state', { headers: { cookie } })).json();
  const original = state.draft;
  ok('state has no secrets', !/publish-key|test-secret|user-token/.test(JSON.stringify(state)));
  const call = async (m, p, b, h = {}) => {
    const r = await get(`/api/${p}`, {
      method: m,
      headers: { cookie, origin: site, 'x-csrf': state.csrf, ...h },
      body:
        b === undefined
          ? undefined
          : typeof b === 'object' && !(b instanceof Uint8Array)
            ? JSON.stringify(b)
            : b,
    });
    const t = await r.text();
    let d;
    try {
      d = JSON.parse(t);
    } catch {
      d = t;
    }
    return { status: r.status, d, headers: r.headers };
  };
  ok(
    'refused without the page key',
    (await call('PUT', 'draft', { content: original, version: 0 }, { 'x-csrf': '' })).status === 403,
  );
  ok(
    'refused from another site',
    (await call('PUT', 'draft', { content: original, version: 0 }, { origin: 'https://evil.example' }))
      .status === 403,
  );
  // ---- drafts
  const c = structuredClone(original);
  c.profile.location = 'Test City';
  c.skills.push({ id: 'secret-skill', name: 'Hidden skill', visible: false, status: 'learning' });
  c.evil = '<script>';
  c.profile.evil = 1;
  c.profile.photo = 'https://evil.example/x.png';
  c.profile.goals = 'a\u202Eb\u0000';
  let r = await call('PUT', 'draft', { content: c, version: 0 });
  ok(
    'draft saved and cleaned',
    r.status === 200 &&
      r.d.draft.profile.location === 'Test City' &&
      !('evil' in r.d.draft) &&
      !('evil' in r.d.draft.profile) &&
      r.d.draft.profile.photo === null &&
      r.d.draft.profile.goals === 'ab',
    r.d,
  );
  ok(
    'older tab cannot overwrite',
    (await call('PUT', 'draft', { content: original, version: 0 })).d.code === 'stale',
  );
  let v = r.d.saved.version;
  let draft = r.d.draft;
  ok(
    'saving does not publish',
    !gh.log.some((l) => l.includes('/git/')) &&
      !JSON.parse(await (await get('/api/state', { headers: { cookie } })).text()).publishedAt,
  );
  ok(
    'nonsense survives',
    (
      await call('PUT', 'draft', {
        content: { skills: 'x', profile: [], projects: [null, 5, { id: '../x' }] },
        version: v,
      })
    ).status === 200,
  );
  v++;
  ok('huge draft refused', (await call('PUT', 'draft', 'x'.repeat(700000))).status === 413);
  const saves = (await call('GET', 'saves')).d;
  const first = (await call('GET', `saves/${saves.at(-1).id}`)).d;
  ok('an earlier save can be opened', first.profile.location === 'Test City');
  r = await call('PUT', 'draft', { content: first, version: v });
  v = r.d.saved.version;
  draft = r.d.draft;
  // ---- files
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), Buffer.alloc(50, 1)]);
  const pdf = Buffer.from('%PDF-1.4 private words');
  const up = (b, name) =>
    call('POST', 'files', new Uint8Array(b), {
      'x-filename': encodeURIComponent(name),
      'content-type': 'application/octet-stream',
    });
  const img = await up(png, '../../Ünï cøde.PNG');
  const cv = await up(pdf, 'My CV.pdf');
  const secret = await up(Buffer.from('%PDF-1.4 secret'), 'secret.pdf');
  ok(
    'uploads stored under safe names',
    img.status === 201 && /^[0-9a-f]{12}-[a-z0-9-]+\.png$/.test(img.d.id) && /-my-cv\.pdf$/.test(cv.d.id),
    [img.d, cv.d],
  );
  for (const [what, b, f] of [
    ['HTML', '<html><script>', 'a.png'],
    ['SVG', '<svg onload=x>', 'a.svg'],
    ['program', 'MZ\x90', 'a.pdf'],
    ['empty file', '', 'a.pdf'],
    ['zip', 'PK\x03\x04 other', 'a.docx'],
  ])
    ok(`${what} refused`, [400, 415].includes((await up(Buffer.from(b, 'latin1'), f)).status));
  ok(
    'image over 5 MB refused',
    (await up(Buffer.concat([png, Buffer.alloc(5.1 * 1048576)]), 'big.png')).status === 413,
  );
  ok(
    'document over 10 MB refused',
    (await up(Buffer.concat([pdf, Buffer.alloc(10.1 * 1048576)]), 'big.pdf')).status === 413,
  );
  ok('owner can open a private file', (await call('GET', `files/${cv.d.id}`)).d === '%PDF-1.4 private words');
  ok(
    'visitor cannot',
    (await get(`/api/files/${cv.d.id}`)).status === 401 &&
      !(await (await get(`/uploads/${cv.d.id}`)).text()).includes('private words'),
  );
  // ---- publishing
  draft.cv = `uploads/${cv.d.id}`;
  draft.achievements.push({
    id: 'priv',
    title: 'Private plan',
    file: `uploads/${secret.d.id}`,
    visible: false,
  });
  draft.profile.photo = `uploads/${img.d.id}`;
  draft.projects[0].github = 'javascript:alert(1)';
  r = await call('PUT', 'draft', { content: draft, version: v });
  v = r.d.saved.version;
  draft = r.d.draft;
  const before = gh.refs.main;
  r = await call('POST', 'publish', { version: v });
  ok(
    'bad link stops publishing',
    r.status === 422 && r.d.data.some((p) => /https/.test(p.message)) && gh.refs.main === before,
    r.d,
  );
  draft.projects[0].github = 'https://github.com/a/b';
  r = await call('PUT', 'draft', { content: draft, version: v });
  v = r.d.saved.version;
  ok('publishing an old review refused', (await call('POST', 'publish', { version: v - 1 })).status === 409);
  ok(
    'files must be sent first',
    (await call('POST', 'publish', { version: v })).status === 409 && gh.refs.main === before,
  );
  for (const f of [img, cv])
    ok(`file sent: ${f.d.name}`, (await call('POST', `publish/file/${f.d.id}`, {})).status === 200);
  gh.status = 401;
  r = await call('POST', 'publish', { version: v });
  ok('expired key explained', r.status === 502 && /key/.test(r.d.error) && gh.refs.main === before);
  gh.status = 200;
  r = await call('POST', 'publish', { version: v });
  ok('published', r.status === 200 && gh.refs.main === r.d.sha, r.d);
  const pub = JSON.parse(gh.file('content/site.json'));
  ok(
    'GitHub has the public content',
    pub.profile.location === 'Test City' && pub.cv === `uploads/${cv.d.id}`,
  );
  ok(
    'hidden entries and private files never reach GitHub',
    !/Hidden skill|Private plan|secret/.test(JSON.stringify(pub)) &&
      ![...gh.blobs.values()].some((b) => b.includes('secret') || b.includes('Private plan')),
  );
  ok(
    'files arrive intact',
    Buffer.compare(gh.file(`public/uploads/${cv.d.id}`), pdf) === 0 &&
      Buffer.compare(gh.file(`public/uploads/${img.d.id}`), png) === 0,
  );
  ok('other files untouched', gh.paths().includes('README.md'));
  // ---- deployment status tells the truth
  ok('pending, not "live"', (await call('GET', 'deployment')).d.state === 'pending');
  const { fingerprint } = await import('../cms/content.ts');
  const put = (print) => writeFileSync(join(s.dir, 'dist/version.json'), JSON.stringify({ content: print }));
  put('something-else');
  ok('older website is not "live"', (await call('GET', 'deployment')).d.state === 'pending');
  put(await fingerprint(pub));
  await new Promise((z) => setTimeout(z, 1500));
  ok(
    'live once the website carries it',
    (await call('GET', 'deployment')).d.state === 'live',
    (await call('GET', 'deployment')).d,
  );
  // ---- a change made by hand on GitHub
  const hand = structuredClone(pub);
  hand.profile.location = 'Edited on GitHub';
  gh.commit({ 'content/site.json': JSON.stringify(hand) });
  draft.profile.location = 'Edited here';
  r = await call('PUT', 'draft', { content: draft, version: v });
  v = r.d.saved.version;
  ok(
    'hand edit is not overwritten silently',
    (await call('POST', 'publish', { version: v })).d.code === 'conflict' &&
      JSON.parse(gh.file('content/site.json')).profile.location === 'Edited on GitHub',
  );
  r = await call('POST', 'draft/revert', { from: 'github', version: v });
  v = r.d.saved.version;
  ok('GitHub version can be loaded', r.d.draft.profile.location === 'Edited on GitHub');
  draft.cv = null;
  r = await call('PUT', 'draft', { content: draft, version: v });
  v = r.d.saved.version;
  ok('used file cannot be deleted', (await call('DELETE', `files/${cv.d.id}`)).status === 409);
  r = await call('POST', 'publish', { version: v, replace: true });
  ok(
    'replaces when told to; the CV leaves the site',
    r.status === 200 &&
      !gh.paths().includes(`public/uploads/${cv.d.id}`) &&
      gh.paths().includes(`public/uploads/${img.d.id}`),
    r.d,
  );
  ok(
    'unused file can be deleted',
    (await call('DELETE', `files/${cv.d.id}`)).status === 200 &&
      (await call('GET', `files/${cv.d.id}`)).status === 404,
  );
  r = await call('POST', 'publish', { version: v });
  ok('nothing new makes no commit', r.d.unchanged === true);
  draft.profile.location = 'Mistake';
  r = await call('PUT', 'draft', { content: draft, version: v });
  r = await call('POST', 'draft/revert', { from: 'published', version: r.d.saved.version });
  ok('draft goes back to the published version', r.d.draft.profile.location === 'Edited here');
  for (const u of [
    'http://example.com',
    'https://localhost/x',
    'https://127.0.0.1/',
    'https://a.internal/',
    'https://[::1]/',
  ])
    ok(`link check refuses ${u}`, (await call('POST', 'link', { url: u })).status === 400);
  ok('the publishing key goes only to GitHub', [...gh.seenTokens].join() === 'Bearer publish-key');
  // ---- content edited in the repository while the dashboard holds unpublished work
  const { clean, merge, publicContent } = await import('../cms/content.ts');
  const held = (await call('GET', 'state')).d;
  const mine = structuredClone(held.draft);
  const point = (c, id) => c.map.checkpoints.find((x) => x.id === id);
  mine.profile.location = 'Unpublished edit';
  mine.skills[0].visible = false;
  mine.education.push({ ...mine.education[0], id: 'my-new-one', qualification: 'My new entry' });
  r = await call('PUT', 'draft', { content: mine, version: held.saved.version });
  const theirs = structuredClone(publicContent(held.published));
  const gone = theirs.skills.at(-1).id;
  theirs.edition += 1;
  theirs.profile.tabTitle = 'Tab | test';
  point(theirs, 'projects').title = 'My projects';
  theirs.skills = [
    ...theirs.skills.filter((x) => x.id !== gone),
    { ...theirs.skills[0], id: 'from-repository', name: 'Repository skill' },
  ];
  gh.commit({ 'content/site.json': JSON.stringify(theirs) });
  writeFileSync(join(s.dir, 'content/site.json'), JSON.stringify(theirs));
  put(await fingerprint(theirs));
  let after;
  for (let i = 0; i < 40; i++) {
    after = (await call('GET', 'state')).d;
    if (after?.published?.edition === theirs.edition) break;
    await new Promise((z) => setTimeout(z, 500));
  }
  const d2 = after.draft;
  ok('a browser tab title set in the repository arrives in the draft', d2.profile.tabTitle === 'Tab | test');
  ok(
    'repository edits arrive in the draft',
    d2.edition === theirs.edition &&
      point(d2, 'projects').title === 'My projects' &&
      d2.skills.some((x) => x.id === 'from-repository') &&
      !d2.skills.some((x) => x.id === gone),
    d2.skills,
  );
  ok(
    'unpublished and hidden work stays',
    d2.profile.location === 'Unpublished edit' &&
      d2.skills.some((x) => x.id === mine.skills[0].id && !x.visible) &&
      d2.education.some((x) => x.id === 'my-new-one'),
  );
  ok('the website still counts as live', after.deployment.state === 'live', after.deployment);
  r = await call('POST', 'publish', { version: after.saved.version });
  const out = JSON.parse(gh.file('content/site.json'));
  ok(
    'publishing then needs no conflict',
    r.status === 200 &&
      out.profile.location === 'Unpublished edit' &&
      out.skills.some((x) => x.id === 'from-repository'),
    r,
  );
  after = (await call('GET', 'state')).d;
  ok(
    'nothing is left over afterwards',
    fingerprint && JSON.stringify(after.draft) === JSON.stringify(after.published),
  );
  ok(
    'both sides changed the same field: the dashboard wins',
    merge({ a: 1, b: 1 }, { a: 2, b: 1 }, { a: 3, b: 4 }).a === 2 &&
      merge({ a: 1, b: 1 }, { a: 2, b: 1 }, { a: 3, b: 4 }).b === 4,
  );
  const old = clean({
    ...held.published,
    edition: undefined,
    services: [{ id: 's', title: 'Old' }],
    career: [{ id: 'q', role: 'Tester', kind: 'Job' }],
  });
  ok(
    'skill levels stay between 1 and 100',
    clean({
      skills: [
        { name: 'a', percent: 40 },
        { name: 'b', percent: 400 },
        { name: 'c', percent: '<b>' },
      ],
    })
      .skills.map((x) => x.percent)
      .join() === '40,,',
  );
  ok(
    'older content opens',
    old.services[0].title === 'Old' && old.edition === 1 && old.career[0].kind === 'none',
  );
  // ---- from six islands, and from seven, to eight: what the owner has, published and unpublished, moves along
  {
    const spot = (id, title, visible = true) => ({ id, title, intro: null, visible });
    const ship = clean(JSON.parse(readFileSync(new URL('../content/site.json', import.meta.url))));
    const { services, ...six } = structuredClone(ship);
    const before = clean({
      ...six,
      edition: 4,
      map: {
        ...ship.map,
        checkpoints: [
          spot('about', 'About me'),
          spot('services', 'Experience'),
          spot('projects', 'Skills and Projects'),
          spot('credentials', 'Achievements and Certifications'),
          spot('documents', 'Documentation'),
          spot('contact', 'Contact'),
        ],
      },
    });
    const draft = clean({
      ...before,
      career: [{ id: 'x', role: 'Not published yet', visible: true }],
      map: {
        ...before.map,
        checkpoints: before.map.checkpoints.map((x) =>
          x.id === 'contact' ? { ...x, title: 'Say hello' } : x,
        ),
      },
    });
    const now = merge(publicContent(before), draft, ship);
    const names = now.map.checkpoints
      .filter((x) => x.visible)
      .map((x) => x.title)
      .join();
    ok(
      'eight islands in the new order, own names kept',
      names === 'About me,Services,Skills,Projects,Experiences,Credentials,Write-ups,Say hello',
      names,
    );
    ok(
      'services arrive, unpublished work stays',
      services.length > 0 &&
        now.services.length === services.length &&
        now.career[0].role === 'Not published yet',
    );
    const { writeups, ...rest } = structuredClone(ship);
    const seven = clean({
      ...rest,
      edition: 6,
      map: {
        ...ship.map,
        checkpoints: [
          spot('about', 'About me'),
          spot('projects', 'Projects'),
          spot('services', 'Services'),
          spot('skills', 'Skills'),
          spot('experience', 'Experience'),
          spot('credentials', 'Achievements and Certifications'),
          spot('contact', 'Contact'),
        ],
      },
    });
    const mine7 = structuredClone(seven);
    mine7.skills[0].percent = 77;
    mine7.map.checkpoints.find((x) => x.id === 'skills').title = 'My skills';
    const then = merge(publicContent(seven), mine7, ship);
    ok(
      'from seven to eight, with the draft kept',
      then.map.checkpoints.map((x) => x.title + (x.visible ? '' : ' hidden')).join() ===
        'About me,Services,My skills,Projects,Experiences,Credentials,Write-ups,Contact' &&
        then.skills[0].percent === 77 &&
        Array.isArray(then.writeups),
      then.map.checkpoints,
    );
  }
  {
    // the old list of documents became one CV
    const file = 'uploads/0123456789ab-cv.pdf';
    const list = (visible, f = file) =>
      clean({
        documents: [
          { id: 'a', title: 'Notes', kind: 'technical', file, visible: true },
          { id: 'b', title: 'CV', kind: 'cv', file: f, visible },
        ],
      });
    ok('a CV that was shown moves along', list(true).cv === file && !('documents' in list(true)));
    ok(
      'a CV that was hidden stays private',
      list(false).cv === null && !JSON.stringify(publicContent(list(false))).includes(file),
    );
    ok(
      'only PDF and DOCX count as a CV',
      list(true, 'uploads/0123456789ab-cv.png').cv === null && clean({ cv: '../secret.pdf' }).cv === null,
    );
  }
  ok(
    'the default theme is one of three, light if missing',
    clean({}).look.theme === 'light' &&
      clean({ look: { theme: '<b>' } }).look.theme === 'light' &&
      ['light', 'dark', 'system'].every((theme) => clean({ look: { theme } }).look.theme === theme),
  );
  // ---- ending
  ok(
    'logout',
    (await call('POST', 'auth/logout')).status === 200 &&
      (await get('/api/state', { headers: { cookie } })).status === 401,
  );
  let last;
  for (let i = 0; i < 25; i++) last = await get('/api/auth/login');
  ok('too many sign-ins are slowed down', last.headers.get('location') === '/admin/?problem=slow');
  const pubFiles = readdirSync(join(s.dir, 'dist/assets'))
    .filter((f) => f.endsWith('.js'))
    .map((f) => readFileSync(join(s.dir, 'dist/assets', f), 'utf8'))
    .join('');
  ok(
    'no server names or keys in browser code',
    !/CLIENT_SECRET|CF_API_TOKEN|publish-key|api\.github\.com/.test(pubFiles),
  );
} catch (e) {
  bad++;
  console.log('  FAIL', e, s.output().slice(-1500));
}
s.stop();
console.log(`\n${n - bad} of ${n} passed`);
process.exit(bad ? 1 : 0);
