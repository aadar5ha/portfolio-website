/* Uses the dashboard like a person would, in a real browser.  Run: npm run test:browser  (needs Playwright) */
const { chromium } = require('playwright');
const { join } = require('path');
const out = process.env.SHOTS;
(async () => {
  const { start } = await import('./start.mjs');
  const s = await start(8798);
  const { gh } = s;
  let bad = 0;
  let n = 0;
  const ok = (name, pass, info = '') => {
    n++;
    if (!pass) bad++;
    console.log(`${pass ? '  ok  ' : '  FAIL'} ${name}${pass ? '' : ` -> ${JSON.stringify(info)}`}`);
  };
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  const p = await ctx.newPage();
  const errors = [];
  p.setDefaultTimeout(7000);
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  p.on('pageerror', (e) => errors.push(String(e)));
  const shot = async (name, page = p) => {
    if (out) {
      await page.waitForTimeout(350);
      await page.screenshot({ path: join(out, `cms-${name}.png`) });
    }
  };
  const nav = (t) => p.locator('nav a, nav button').filter({ hasText: t }).first().click();
  const seen = (l) =>
    l
      .first()
      .waitFor({ timeout: 3000 })
      .then(
        () => true,
        () => false,
      );
  const save = async () => {
    await p.getByRole('button', { name: 'Save draft' }).last().click();
    await p.getByText('Draft saved.').waitFor();
  };
  const png = await (async () => {
    const q = await ctx.newPage();
    await q.setContent('<body style="margin:0;background:linear-gradient(120deg,#565c30,#e3c28a)">');
    const x = await q.screenshot();
    await q.close();
    return x;
  })();
  try {
    await p.goto(`${s.site}/admin/`);
    await shot('signin');
    await p.getByText('Sign in with GitHub').click();
    await p.getByRole('heading', { name: 'Overview' }).waitFor();
    ok('signs in', true);
    await p.waitForTimeout(2500);
    await shot('overview');
    ok(
      'counts are real',
      (await p.locator('.counts').innerText())
        .replace(/\s+/g, ' ')
        .startsWith('1 Projects 5 Services 2 Skills 2 Education 0 Credentials 1 Write-ups'),
      await p.locator('.counts').innerText(),
    );
    ok('no invented deployment', /Not published from here yet/.test(await p.locator('.status').innerText()));
    await nav('Profile');
    await p.getByLabel('Location').fill('Test Town');
    await p.getByLabel('Career interests').fill('Backend');
    await p.keyboard.press('Enter');
    await p.getByLabel('Extended biography').fill('**Bold** words <img src=x onerror=alert(1)>');
    await p
      .getByText('Upload image')
      .locator('input')
      .setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: png });
    await p.locator('.file img').waitFor();
    await shot('profile');
    ok('unsaved bar shows', await seen(p.getByText('Unsaved changes')));
    await nav('Education');
    await nav('Profile');
    ok('edits survive moving around', (await p.getByLabel('Location').inputValue()) === 'Test Town');
    let warned = false;
    p.once('dialog', async (d) => {
      warned = d.type() === 'beforeunload';
      await d.dismiss();
    });
    await p.reload({ timeout: 2500 }).catch(() => {});
    ok(
      'warns before leaving with unsaved edits',
      warned && (await p.getByLabel('Location').inputValue()) === 'Test Town',
    );
    await save();
    // skills: move between groups
    await nav('Skills');
    await p.getByRole('link', { name: 'New skill' }).click();
    await p.getByLabel('Name', { exact: false }).first().fill('Docker');
    await p.getByText('← All skills').click();
    ok(
      'new skill is in Learning',
      await seen(
        p
          .locator('section', { has: p.getByRole('heading', { name: 'Actively learning' }) })
          .getByText('Docker'),
      ),
    );
    await p.getByLabel('Group for Docker').selectOption('current');
    ok(
      'moves to Current',
      await seen(
        p.locator('section', { has: p.getByRole('heading', { name: 'Currently used' }) }).getByText('Docker'),
      ),
    );
    await p.getByRole('button', { name: 'Move Docker up' }).click();
    ok(
      'reorders',
      (await p.locator('.rows').first().locator('b').allInnerTexts()).join() === 'Python,Docker,Django',
      await p.locator('.rows').first().locator('b').allInnerTexts(),
    );
    await shot('skills');
    // projects: create, duplicate, delete with confirmation
    await nav('Projects');
    await p.getByRole('link', { name: 'New project' }).click();
    await p.getByLabel('Project name').fill('Test project');
    await p.getByLabel('GitHub URL').fill('github.com/me');
    await p.getByLabel('Live demo URL').click();
    ok('bad address explained', await seen(p.getByText('Use a full address')));
    await shot('project');
    await nav('Publish Changes');
    ok('publish lists what to fix', await seen(p.getByText('Short description is empty.')));
    await p.getByRole('link', { name: 'Projects: Test project' }).first().click();
    await p.getByLabel('GitHub URL').fill('https://github.com/me/x');
    await p.getByLabel('Short description').fill('A short test.');
    await p
      .getByText('Add screenshots')
      .locator('input')
      .setInputFiles([
        { name: 'a.png', mimeType: 'image/png', buffer: png },
        { name: 'b.png', mimeType: 'image/png', buffer: png },
      ]);
    await p.waitForFunction(() => document.querySelectorAll('.shot').length === 2);
    ok('gallery takes several images', true);
    await p.getByText('← All projects').click();
    await p.getByRole('button', { name: 'Duplicate Test project' }).click();
    ok('duplicate starts hidden', await seen(p.locator('li.off', { hasText: 'Test project (copy)' })));
    await p.getByRole('button', { name: 'Delete Test project (copy)' }).click();
    await p.keyboard.press('Escape');
    ok('Escape keeps it', await seen(p.getByText('Test project (copy)')));
    await p.getByRole('button', { name: 'Delete Test project (copy)' }).click();
    await p.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    ok('deletes after confirming', !(await p.getByText('Test project (copy)').isVisible()));
    // CV, contact, achievements, education, map
    ok(
      'Documentation is gone',
      (await p.getByRole('link', { name: /Documentation|document/i }).count()) === 0,
    );
    await nav('CV / Resume');
    ok('says there is no CV yet', await seen(p.getByText('No CV yet')));
    await p
      .getByText('Upload file')
      .locator('input')
      .setInputFiles({ name: 'cv.png', mimeType: 'image/png', buffer: png });
    ok(
      'an image is not taken as a CV',
      (await p
        .getByText('cv.png is not a PDF')
        .waitFor()
        .then(() => true)) && (await seen(p.getByText('No CV yet'))),
    );
    await p
      .getByText('Upload file')
      .locator('input')
      .setInputFiles({ name: 'cv.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 cv') });
    await p.getByRole('link', { name: 'cv.pdf' }).waitFor();
    ok(
      'says what to do next',
      (await seen(p.getByText('Not published yet'))) &&
        !(await p.getByText('cv.png is not a PDF').isVisible()),
    );
    await shot('cv');
    await nav('Contact & Social Links');
    await p.getByRole('button', { name: 'Add a link' }).click();
    await p.locator('.card input').first().fill('GitHub');
    await p.locator('.card input[type=url]').fill('https://github.com/tester');
    await nav('Credentials');
    await p.getByRole('link', { name: 'New credential' }).first().click();
    await p.getByLabel('Title').fill('Test award');
    await p.getByLabel('Issue date').fill('2025-03');
    await p.getByText('← All credentials').click();
    ok('credential listed', await seen(p.getByText('Test award')));
    await nav('Write-ups');
    await p.getByRole('link', { name: 'New write-up' }).first().click();
    await p.getByLabel('Title').fill('Test write-up');
    await p.getByLabel('Difficulty').selectOption('Medium');
    await nav('Publish Changes');
    ok('an empty write-up cannot be published', await seen(p.getByText('Write the text or add a link')));
    await p.getByRole('link', { name: 'Write-ups: Test write-up' }).first().click();
    await p.getByLabel('The text').fill('# The goal');
    await p.getByText('← All write-ups').click();
    ok('write-up listed', await seen(p.getByText('Test write-up')));
    await nav('Education');
    await p.getByRole('link', { name: /BSc CSIT/ }).click();
    await p.getByLabel('Start year').fill('2024');
    await p.getByLabel('End year').fill('2028');
    await nav('Experience');
    await p.getByRole('link', { name: 'New experience entry' }).first().click();
    await p.getByLabel('Role').fill('Test intern');
    await p.getByLabel('Type').selectOption('Internship');
    await p.getByLabel('Start date').fill('2025-02');
    await p.getByText('← All experience').click();
    ok('career entry listed', await seen(p.getByText('Internship · New')));
    await nav('Map Navigation');
    await p.getByRole('switch', { name: 'Show Credentials' }).click();
    await p.getByLabel('Open to').fill('Open to test work.');
    await p.getByRole('button', { name: 'Move Projects up' }).click();
    await shot('map');
    await nav('Settings');
    ok(
      'the default theme is a choice',
      (await p.getByLabel('Theme for new visitors').inputValue()) === 'light',
    );
    await p.getByLabel('Theme for new visitors').selectOption('dark');
    await save();
    // preview is private and shows the draft
    await nav('Preview Website');
    const f = p.frameLocator('.preview iframe');
    await f.locator('#checkpoint-1').waitFor();
    await p.waitForTimeout(3500);
    ok(
      'preview shows the draft: order and hiding',
      (await f.locator('.label b').allTextContents()).join() ===
        'About me,Services,Projects,Skills,Experience,Write-ups,Contact',
      await f.locator('.label b').allInnerTexts(),
    );
    ok('preview opens in the chosen theme', (await f.locator('html').getAttribute('data-theme')) === 'dark');
    ok('preview has the Download CV button', (await f.locator('.masthead .cv').count()) === 1);
    await shot('preview');
    ok('"Open to" shows once filled in', await seen(f.getByText('Open to test work.')));
    await f.locator('#checkpoint-1').click({ force: true });
    await p.waitForTimeout(1200);
    ok(
      'preview has the new text and photo',
      /Test Town/.test(await f.locator('.content').innerText()) &&
        (await f.locator('.portrait').evaluate((i) => i.complete && i.naturalWidth > 0)),
    );
    ok(
      'typed HTML stays text',
      /<img src=x/.test(await f.locator('.content').innerText()) &&
        (await f.locator('.content img[src=x]').count()) === 0,
    );
    await shot('preview2');
    const visitor = await b.newContext();
    const v = await visitor.newPage();
    await v.goto(s.site);
    ok('visitors still see the old site', (await v.locator('.label b').allInnerTexts()).length === 8);
    await v.close();
    // publish
    await nav('Publish Changes');
    ok(
      'warns which files become public',
      (await seen(p.getByText('These files will become public'))) &&
        (await p.locator('.note li').count()) === 4,
      await p.locator('.note li').allInnerTexts(),
    );
    await shot('publish');
    const before = gh.refs.main;
    await p.getByRole('button', { name: 'Publish…' }).click();
    await shot('confirm');
    ok('asks before publishing', gh.refs.main === before);
    await p.getByRole('dialog').getByRole('button', { name: 'Publish' }).click();
    await p.getByText('Deployment pending').waitFor({ timeout: 15000 });
    ok('says pending, not done', gh.refs.main !== before);
    ok('nothing left to publish', await seen(p.getByText('No changes to publish')));
    await shot('published');
    await nav('CV / Resume');
    ok('the CV page says it is published', await seen(p.getByText('Your CV is published')));
    ok(
      'photo location data removed: images re-made as WebP',
      gh
        .paths()
        .filter((x) => x.startsWith('public/uploads/'))
        .filter((x) => x.endsWith('.webp')).length === 3,
      gh.paths(),
    );
    // cancel, session end, logout
    await nav('Profile');
    await p.getByLabel('Location').fill('Wrong');
    await p.getByRole('button', { name: 'Cancel changes' }).click();
    await p.getByRole('dialog').getByRole('button', { name: 'Drop them' }).click();
    ok('cancel brings back the draft', (await p.getByLabel('Location').inputValue()) === 'Test Town');
    await p.getByLabel('Location').fill('Kept');
    const old = await ctx.cookies();
    await ctx.clearCookies();
    await p.getByRole('button', { name: 'Save draft' }).click();
    await p.getByText('Your session has ended.').first().waitFor();
    ok('ended session keeps the text', (await p.getByLabel('Location').inputValue()) === 'Kept');
    await ctx.addCookies(old);
    await p.getByRole('button', { name: 'I have signed in' }).click();
    await p.getByText('Your session has ended.').first().waitFor({ state: 'detached' });
    await save();
    ok('and saves after signing in again', true);
    await nav('Settings');
    const [d] = await Promise.all([
      p.waitForEvent('download'),
      p.getByRole('button', { name: 'Download a backup' }).click(),
    ]);
    const back = JSON.parse(require('fs').readFileSync(await d.path(), 'utf8'));
    ok(
      'backup has content and files',
      back.content.profile.location === 'Kept' &&
        back.files.length === 4 &&
        back.files.every((x) => x.data.length > 10),
    );
    await shot('settings');
    // dark first, light on request, readable in both
    const look = () =>
      p.evaluate(() => {
        const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const rgb = (v) => {
          c.clearRect(0, 0, 1, 1);
          c.fillStyle = v;
          c.fillRect(0, 0, 1, 1);
          return [...c.getImageData(0, 0, 1, 1).data];
        };
        const lum = (v) => {
          const [r, g, b] = v.map((x) => ((x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const behind = (e) => {
          for (; e; e = e.parentElement) {
            const v = rgb(getComputedStyle(e).backgroundColor);
            if (v[3] === 255) return v;
          }
          return [255, 255, 255];
        };
        const weak = [];
        for (const e of document.querySelectorAll('body *')) {
          if (
            ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) ||
            !e.offsetParent ||
            e.closest('.sr, :disabled')
          )
            continue;
          const x = lum(rgb(getComputedStyle(e).color));
          const y = lum(behind(e));
          const k = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
          if (k < 4.5) weak.push(`${e.textContent.slice(0, 24)} ${k.toFixed(1)}`);
        }
        return {
          theme: document.documentElement.dataset.theme,
          dark: lum(rgb(getComputedStyle(document.body).backgroundColor)) < 0.1,
          weak,
        };
      });
    for (const theme of ['dark', 'light']) {
      for (const page of ['Overview', 'Profile', 'Projects', 'Publish Changes', 'Settings']) {
        await nav(page);
        await p.waitForTimeout(300);
        const l = await look();
        ok(
          `${theme} dashboard: ${page} is readable`,
          l.theme === theme && l.dark === (theme === 'dark') && !l.weak.length,
          l,
        );
      }
      await shot(`look-${theme}`);
      await nav(theme === 'dark' ? 'Light dashboard' : 'Dark dashboard');
    }
    await nav('Light dashboard');
    await p.reload();
    await p.getByRole('heading', { level: 1 }).waitFor();
    ok('the dashboard remembers the choice', (await look()).theme === 'light');
    await nav('Dark dashboard');
    // small screens and basic accessibility
    for (const [w, h, name] of [
      [390, 844, 'phone'],
      [820, 1100, 'tablet'],
    ]) {
      await p.setViewportSize({ width: w, height: h });
      for (const page of [
        'overview',
        'profile',
        'career',
        'skills',
        'projects',
        'map',
        'publish',
        'settings',
      ]) {
        await p.goto(`${s.site}/admin/#/${page}`);
        await p.waitForTimeout(150);
        const wide = await p.evaluate(() => {
          const m = document.querySelector('main');
          return m.scrollWidth - m.clientWidth;
        });
        if (wide > 0) ok(`${name}: ${page} fits`, false, wide);
        if (page === 'skills' || page === 'overview') await shot(`${name}-${page}`);
      }
      ok(`${name}: every page fits`, true);
    }
    ok(
      'every control has a name',
      (await p.evaluate(
        () =>
          [...document.querySelectorAll('button,input,select,textarea,a')].filter(
            (e) => !(e.labels?.length || e.getAttribute('aria-label') || e.textContent.trim()),
          ).length,
      )) === 0,
    );
    await p.setViewportSize({ width: 1280, height: 860 });
    await nav('Logout');
    await p.getByText('Sign in with GitHub').waitFor();
    await p.goto(`${s.site}/admin/preview`);
    ok('logged out: preview closed too', await seen(p.getByText('Sign in with GitHub')));
    const real = errors.filter((e) => !/401|ERR_|404/.test(e));
    ok('no errors in the browser console', !real.length, real);
  } catch (e) {
    bad++;
    console.log('  FAIL', String(e).slice(0, 700));
    await p.screenshot({ path: '/tmp/cms-fail.png' });
  }
  await b.close();
  s.stop();
  console.log(`\n${n - bad} of ${n} passed`);
  process.exit(bad ? 1 : 0);
})();
