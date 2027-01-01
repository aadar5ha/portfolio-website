/* Drives the built website in a real browser. Run `npm run build` first, then: npm run test:site
   SITE=http://… tests another copy, SHOTS=dir saves pictures. */
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const PORT = 4199;
const SITE = process.env.SITE || `http://localhost:${PORT}/`;
const SHOTS = process.env.SHOTS;
let good = 0;
let bad = 0;
const ok = (name, pass, note = '') => {
  pass ? good++ : bad++;
  if (!pass) console.log(`FAIL  ${name} ${note}`);
};
const SIZES = [
  ['desktop', 1366, 768],
  ['large desktop', 1920, 1080],
  ['small laptop', 1024, 700],
  ['tablet', 768, 1024],
  ['phone', 390, 844],
  ['small phone', 320, 640],
  ['phone sideways', 844, 390],
];

(async () => {
  const server = process.env.SITE
    ? null
    : spawn(
        process.execPath,
        [path.join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--port', PORT, '--strictPort'],
        { cwd: root, stdio: 'ignore' },
      );
  for (let i = 0; server && i < 50; i++) {
    try {
      await fetch(SITE);
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  const c =
    (await (await fetch(new URL('content.json', SITE)).catch(() => null))?.json().catch(() => null)) ??
    require('../content/site.json');
  const stops = c.map.checkpoints.filter((s) => s.visible);
  const cv = c.cv;
  const first = c.look?.theme === 'dark' ? 'dark' : 'light';
  const other = first === 'light' ? 'dark' : 'light';
  const CANVAS = { light: 'rgb(244, 246, 243)', dark: 'rgb(11, 19, 23)' };
  const open = async (w, h, options = {}) => {
    const context = await browser.newContext({
      viewport: { width: w, height: h },
      hasTouch: w < 900,
      isMobile: w < 900,
      ...options,
    });
    const page = await context.newPage();
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('requestfailed', (r) => errors.push(`failed ${r.url()}`));
    page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
    await page.goto(SITE);
    await page.waitForSelector('.label');
    await page.evaluate(() => document.fonts.ready.then(() => 0));
    return { page, errors, context };
  };
  const closed = (page) => page.waitForSelector('.dossier', { state: 'detached' });
  const turnTo = async (page, theme) => {
    await page.locator(`button[aria-label="Switch to ${theme} theme"]`).click();
    await page.waitForFunction(
      (theme) =>
        document.documentElement.dataset.theme === theme &&
        !document.documentElement.hasAttribute('data-turning'),
      theme,
    );
  };

  const check = async ([size, w, h]) => {
    const { page, errors, context } = await open(w, h);
    const t = (n) => `${size}: ${n}`;
    ok(
      t(`${first} theme first`),
      await page.evaluate(
        (first) =>
          document.documentElement.dataset.theme === first &&
          getComputedStyle(document.documentElement).colorScheme === first,
        first,
      ),
    );
    ok(
      t('each island has its glow, behind it and out of the way'),
      await page.evaluate(() => {
        const g = [...document.querySelectorAll('.glow')];
        const l = [...document.querySelectorAll('.land')];
        return (
          g.length === l.length &&
          getComputedStyle(g[0]).pointerEvents === 'none' &&
          /contours/.test(getComputedStyle(document.querySelector('.world'), '::before').backgroundImage) &&
          g.every((e, i) => {
            const a = e.getBoundingClientRect();
            const b = l[i].getBoundingClientRect();
            return Math.abs(a.left + a.width / 2 - b.left - b.width / 2) < b.width * 0.1;
          })
        );
      }),
    );
    ok(
      t('all eight islands are there'),
      (await page.locator('.stop .island').count()) === 8 && stops.length === 8,
    );
    const view = await page.evaluate(() => {
      const v = document.querySelector('.viewport');
      const l = document.querySelector('.land').getBoundingClientRect();
      return {
        side: v.scrollWidth - v.clientWidth,
        page: document.documentElement.scrollWidth - innerWidth,
        land: l.width / innerWidth,
      };
    });
    const roles = await page.evaluate(() => {
      const wide = document.querySelector('.viewport').clientWidth;
      return [...document.querySelectorAll('.role')]
        .map((r) => {
          const box = r.querySelector('rect').getBoundingClientRect();
          const text = r.querySelector('text').getBoundingClientRect();
          const land = r.closest('.land').getBoundingClientRect();
          const fits = text.left >= box.left && text.right <= box.right;
          const shown =
            box.left >= Math.max(0, land.left) &&
            box.right <= Math.min(wide, land.right) &&
            box.top >= land.top;
          return fits && shown ? '' : r.textContent;
        })
        .filter(Boolean);
    });
    ok(t('the role of every tagged place would fit, and is never cut off'), !roles.length, roles.join(' | '));
    ok(t('no sideways scroll'), view.side <= 0 && view.page <= 0, JSON.stringify(view));
    ok(t('islands are large'), view.land > (w < 900 ? 0.85 : 0.55), view.land);
    const moving = () =>
      page.evaluate(() =>
        document
          .getAnimations()
          .filter((a) => a.effect.getTiming().iterations === Infinity)
          .map((a) => ({
            packet: !!a.effect.target.closest('.packets'),
            run: a.playState === 'running',
            // parts of an island: they only live while the island is on screen or next to it
            part: !!a.effect.target.closest('.alive'),
            near: a.effect.target.checkVisibility({ contentVisibilityAuto: true }),
            cheap: a.effect
              .getKeyframes()
              .every((f) =>
                Object.keys(f).every((k) =>
                  ['transform', 'opacity', 'offset', 'computedOffset', 'easing', 'composite'].includes(k),
                ),
              ),
          })),
      );
    await page.evaluate(() => {
      document.querySelector('.viewport').scrollTop +=
        document.querySelector('#checkpoint-3').getBoundingClientRect().top - 200;
    });
    await page.waitForTimeout(250);
    const live = await moving();
    const packets = live.filter((a) => a.packet && !a.part);
    const going = packets.filter((a) => a.run).length;
    const parts = live.filter((a) => a.part && a.near).length;
    ok(
      t('the packets move only where they are seen'),
      // three packets and the light at the socket for each cable
      packets.length === (stops.length - 1) * 4 && going >= 4 && going <= 12,
      `${packets.length} ${going}`,
    );
    ok(
      t('everything that moves by itself is a packet or a small part of an island, and is cheap'),
      live.every((a) => (a.packet || a.part) && a.cheap) && parts > 0 && parts < 70,
      parts,
    );
    await page.evaluate(() => {
      document.querySelector('.viewport').scrollTop = 0;
    });
    const cross = await page.evaluate(() => {
      const words = [
        ...document.querySelectorAll(
          '.welcome > *, .label .name, .label .node, .label .open, .place text, .flag, .tag :not(.role) > rect',
        ),
      ].map((e) => [
        (e.matches('rect') ? e.nextSibling : e).textContent.slice(0, 14) || 'flag',
        e.getBoundingClientRect(),
      ]);
      const hit = [];
      document.querySelectorAll('.cable .sleeve').forEach((c, n) => {
        const m = c.getScreenCTM();
        const l = c.getTotalLength() - 60;
        const half = 9 * m.a;
        for (let s = 0; s < l; s += 8) {
          const p = c.getPointAtLength(s).matrixTransform(m);
          for (const [w, r] of words)
            if (p.x > r.left - half && p.x < r.right + half && p.y > r.top - half && p.y < r.bottom + half)
              hit.push(`${n + 1} ${w}`);
        }
      });
      return [...new Set(hit)];
    });
    ok(t('no cable crosses any words'), !cross.length, cross.join(' | '));
    const names = await page.evaluate(() => {
      const all = [
        ...document.querySelectorAll(
          '.tag :not(.role) > rect, .place, .flag .cloth, .welcome > *, .label .name, .label .node, .label .open',
        ),
      ].map((e) => [
        e.matches('rect') ? e.nextSibling.textContent : e.textContent.slice(0, 14) || 'flag',
        e.getBoundingClientRect(),
        e.matches('rect'),
        e.closest('.land')?.getBoundingClientRect(),
      ]);
      const wide = document.querySelector('.viewport').clientWidth;
      const bad = [];
      all
        .filter((t) => t[2])
        .forEach(([a, p, , land]) => {
          if (p.left < 0 || p.right > wide || p.top < land.top || p.left < land.left || p.right > land.right)
            bad.push(`${a} is cut off`);
          all.forEach(([b, q]) => {
            if (a !== b && p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom)
              bad.push(`${a}/${b}`);
          });
        });
      return { bad, n: all.filter((t) => t[2]).length };
    });
    ok(
      t('two labels on every island, all of them clear of other words'),
      names.n === stops.length * 2 && !names.bad.length,
      `${names.n} ${names.bad.join(' | ')}`,
    );
    const words = await page.evaluate(() => {
      const small = [];
      const hit = [];
      const boxes = [...document.querySelectorAll('.welcome > *, .label')].map((e) => [
        e.className || e.tagName,
        e.getBoundingClientRect(),
      ]);
      document.querySelectorAll('.label span, .label b').forEach((e) => {
        if (![...e.childNodes].some((n) => n.nodeType === 3)) return;
        const r = e.getBoundingClientRect();
        const k = r.height / e.offsetHeight;
        if (parseFloat(getComputedStyle(e).fontSize) * k < 10.4)
          small.push(`${e.className} ${(parseFloat(getComputedStyle(e).fontSize) * k).toFixed(1)}`);
      });
      boxes.forEach(([a, p], i) =>
        boxes.slice(i + 1).forEach(([b, q]) => {
          if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1)
            hit.push(`${a}/${b}`);
        }),
      );
      return { small, hit };
    });
    ok(t('map words readable'), !words.small.length, words.small[0]);
    ok(t('map words do not overlap'), !words.hit.length, words.hit[0]);
    const type = await page.evaluate(() => {
      const f = (q) =>
        getComputedStyle(document.querySelector(q))
          .fontFamily.split(',')[0]
          .replace(/["']| Variable/g, '');
      return [
        '.welcome h2',
        '.label b',
        '.masthead h1',
        '.welcome p',
        '.tool',
        '.label .open',
        '.label .no',
        '.node',
      ]
        .map(f)
        .join();
    });
    ok(
      t('each font keeps its role'),
      type === 'Space Grotesk,Space Grotesk,Space Grotesk,Inter,Inter,Inter,JetBrains Mono,JetBrains Mono',
      type,
    );
    const files = await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .filter((r) => /\.woff2/.test(r.name))
        .map((r) => r.name.split('/').pop()),
    );
    ok(t('loads three font files'), files.length === 3, files.join());
    ok(
      t('every island is drawn soon after the first picture'),
      await page
        .waitForFunction(
          (n) => document.querySelectorAll('.land .island').length === n,
          Math.min(stops.length, 8),
          { timeout: 3000 },
        )
        .then(() => true)
        .catch(() => false),
    );
    const sides = await page.evaluate(() =>
      [...document.querySelectorAll('.stop')].map((s) => {
        const m = (e) => {
          const r = e.getBoundingClientRect();
          return r.left + r.width / 2;
        };
        const open = s.querySelector('.open');
        const arrow = open.querySelector('svg');
        const right = m(s.querySelector('.land')) > open.getBoundingClientRect().left;
        return (
          !document.querySelector('.wide') ||
          (right ? m(arrow) > m(open) : m(arrow) < m(open) && getComputedStyle(arrow).rotate === '180deg')
        );
      }),
    );
    ok(t('every arrow points at its island'), sides.every(Boolean), sides.join());
    ok(
      t('one flag, on Sagarmatha, clear of its name'),
      await page.evaluate(() => {
        const f = document.querySelectorAll('.viewport .flag');
        const p = f[0].closest('.place');
        const c = f[0].querySelector('.cloth').getBoundingClientRect();
        return (
          f.length === 1 &&
          f[0].closest('.land').getBoundingClientRect().top < c.top - 2 &&
          /Sagarmatha/.test(p.textContent) &&
          [...p.querySelectorAll('text')].every((e) => e.getBoundingClientRect().right <= c.left)
        );
      }),
    );
    const link = page.locator('.cv');
    if (cv) {
      ok(
        t('Download CV shows'),
        (await link.isVisible()) &&
          (await link.textContent()) === 'CV' &&
          (await link.getAttribute('aria-label')) === 'Download CV',
      );
      const r = await page.request.get(new URL(await link.getAttribute('href'), SITE).href);
      ok(
        t('the CV opens under a clear name'),
        r.ok() && /-CV\.(pdf|docx)$/.test(await link.getAttribute('download')),
      );
    } else ok(t('no dead CV button'), (await link.count()) === 0);
    ok(
      t('the browser tab has its title, the header only the name'),
      (await page.title()) === (c.profile.tabTitle ?? c.profile.displayName) &&
        (await page.locator('.masthead h1').textContent()) === c.profile.displayName,
      await page.title(),
    );
    ok(
      t('header fits'),
      await page.evaluate(
        () =>
          [...document.querySelectorAll('.masthead > *, .tools > *')]
            .filter((e) => e.offsetParent)
            .every((e) => {
              const r = e.getBoundingClientRect();
              return r.left >= 0 && r.right <= innerWidth;
            }) && document.querySelector('.masthead').offsetHeight < 80,
      ),
    );

    for (let i = 0; i < stops.length; i++) {
      const s = stops[i];
      const n = (x) => t(`${s.title}: ${x}`);
      if (i % 2) await page.locator(`#checkpoint-${i + 1}`).click();
      else
        await page
          .locator('.land')
          .nth(i)
          .evaluate((e) =>
            e.querySelector('.level .top').dispatchEvent(new MouseEvent('click', { bubbles: true })),
          );
      await page.waitForSelector('.dossier');
      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((x) => x.effect.getTiming().iterations !== Infinity)
            .map((x) => x.finished.catch(() => 0)),
        ).then(() => 0),
      );
      const m = await page.evaluate(() => {
        const d = document.querySelector('.dossier');
        const b = d.getBoundingClientRect();
        const q = (e) => d.querySelector(e);
        const c = q('.content');
        const out = [...d.querySelectorAll('.content *')].filter(
          (e) =>
            !e.closest('.sr') &&
            !e.classList.contains('sr') &&
            e.getBoundingClientRect().width &&
            e.getBoundingClientRect().right > c.getBoundingClientRect().right + 1,
        ).length;
        const tiny = [...d.querySelectorAll('.close, .next, .prev, .content button, .content .links a')]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return r.height < 40 || r.width < 40;
          })
          .map((e) => e.className);
        const type = [...d.querySelectorAll('.content p, .content dd, .content dt, .content li')].filter(
          (e) => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 13,
        ).length;
        return {
          w: b.width / innerWidth,
          h: b.height / innerHeight,
          side: c.scrollWidth - c.clientWidth,
          out,
          tiny,
          type,
          text: q('h2').textContent,
          top: c.scrollTop,
          close: q('.close').getBoundingClientRect().bottom <= innerHeight,
          foot: q('.paper > footer').getBoundingClientRect().bottom <= innerHeight + 1,
        };
      });
      ok(n('opens with its heading'), m.text === s.title, m.text);
      ok(
        n(w < 900 ? 'fills the screen' : 'leaves the map around it'),
        w < 900 ? m.w > 0.99 && m.h > 0.99 : m.w > 0.65 && m.w < 0.95 && m.h > 0.8 && m.h < 0.95,
        `${m.w} ${m.h}`,
      );
      ok(n('nothing wider than the popup'), m.side <= 0 && !m.out, JSON.stringify(m));
      ok(n('easy to tap'), !m.tiny.length, m.tiny.join());
      ok(n('readable text'), !m.type);
      ok(n('buttons on screen'), m.close && m.foot && m.top === 0);
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${size.replace(' ', '-')}-${s.id}.png`) });
      if (
        h < 700 &&
        (await page.evaluate(() => {
          const c = document.querySelector('.content');
          return c.scrollHeight > c.clientHeight + 4;
        }))
      ) {
        await page.evaluate(() => {
          document.querySelector('.content').scrollTop = 1e5;
        });
        ok(
          n('scrolls to its end'),
          await page.evaluate(() => {
            const c = document.querySelector('.content');
            return c.scrollTop + c.clientHeight >= c.scrollHeight - 2;
          }),
        );
      }
      await page.locator('.close').click();
      await closed(page);
      ok(
        n('returns to its island'),
        await page.evaluate((k) => document.activeElement.id === `checkpoint-${k}`, i + 1),
      );
    }
    await page.evaluate(() => {
      const v = document.querySelector('.viewport');
      v.scrollTop = v.scrollHeight;
    });
    await page.waitForTimeout(80);
    if (await page.locator('.tall').count()) {
      const rows = await page.evaluate(() =>
        [...document.querySelectorAll('.stop')].map((s) => {
          const box = (q) => s.querySelector(q).getBoundingClientRect();
          const l = box('.label');
          const i = box('.ground');
          const shapes = [
            ...s.querySelectorAll('.ground path, .signal .side, .signal .top, .level .top, .block path'),
          ].map((e) => e.getBoundingClientRect());
          const o = {
            top: Math.min(...shapes.map((r) => r.top)),
            left: Math.min(...shapes.map((r) => r.left)),
            right: Math.max(...shapes.map((r) => r.right)),
          };
          const p = box('.place');
          const a = box('.open svg');
          return {
            top: l.top,
            bottom: l.bottom,
            island: o.top,
            low: i.bottom,
            left: o.left,
            right: o.right,
            name: p.right,
            arrow: getComputedStyle(s.querySelector('.open svg')).rotate,
          };
        }),
      );
      ok(
        t('every name stands above its own island, not under the one before'),
        rows.every(
          (r, i) =>
            r.bottom < r.island + 8 &&
            r.island - r.bottom < 0.16 * w &&
            (!i || r.top > rows[i - 1].low) &&
            r.arrow === '90deg',
        ),
        JSON.stringify(rows.map((r) => [(r.island - r.bottom) | 0])),
      );
      ok(
        t('islands and place names stay inside the screen'),
        rows.every((r) => r.left >= 0 && r.right <= w && r.name <= w),
        JSON.stringify(rows.map((r) => [r.left | 0, r.right | 0, r.name | 0])),
      );
    }
    ok(
      t('controls and last label do not collide'),
      await page.evaluate(() => {
        const a = document.querySelector('.controls').getBoundingClientRect();
        const l = [...document.querySelectorAll('.label')].pop();
        return [...l.children].every((e) => {
          const b = e.getBoundingClientRect();
          return b.right < a.left || b.bottom < a.top || b.top > a.bottom || b.left > a.right;
        });
      }),
    );
    ok(t('no errors'), !errors.length, errors.join(' | '));
    await context.close();
  };
  for (let i = 0; i < SIZES.length; i += 4) await Promise.all(SIZES.slice(i, i + 4).map(check));

  /* one long visit on a desktop */
  const { page, errors, context } = await open(1366, 768);
  const text = () => page.locator('#dossier-title').textContent();
  const scroll = () => page.evaluate(() => document.querySelector('.viewport').scrollTop);
  await page.keyboard.press('Tab');
  await page.locator('#checkpoint-1').focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('.dossier');
  for (let i = 1; i < stops.length; i++) await page.locator('.next').click();
  ok('Next leads to the last section', (await text()) === stops.at(-1).title);
  ok('the last button returns to the map', /Back to the map/.test(await page.locator('.next').textContent()));
  await page.locator('.prev').click();
  ok('Previous works', (await text()) === stops.at(-2).title);
  await page.keyboard.press('ArrowRight');
  ok('arrow keys move', (await text()) === stops.at(-1).title);
  await page.locator('.rail button').first().click();
  ok(
    'the section list works',
    (await text()) === stops[0].title && (await page.locator('.rail [aria-current]').count()) === 1,
  );
  const type = async (s) => {
    await page.locator('#command').fill(s);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(40);
  };
  await type('help');
  ok('help prints the commands', /list every section/.test(await page.locator('.log').textContent()));
  await type('ls');
  ok('ls lists every section', (await page.locator('.names .link').count()) === stops.length);
  await type('<img src=x onerror=alert(1)>');
  ok(
    'typed text stays text',
    (await page.locator('.log img').count()) === 0 &&
      /I don’t know/.test(await page.locator('.log').textContent()),
  );
  await type('clear');
  ok('clear empties it', (await page.locator('.log').textContent()) === '');
  await type('cat contact');
  ok('cat opens a section', (await text()) === stops.find((s) => s.id === 'contact').title);
  await type('sudo ls');
  ok('the easter egg answers', /not in the blood/.test(await page.locator('.log').textContent()));
  await type('skills');
  await page.waitForTimeout(600);
  const bars = await page.evaluate(() =>
    [...document.querySelectorAll('.skills > li')].map((li) => {
      const m = li.querySelector('.meter');
      return {
        name: li.querySelector('h3').textContent,
        says: li.querySelector('.skill-top b')?.textContent,
        share: m && m.firstElementChild.getBoundingClientRect().width / m.getBoundingClientRect().width,
        parts: m?.children.length,
      };
    }),
  );
  ok(
    'every skill bar is one piece and as long as its percentage',
    bars.length === c.skills.filter((s) => s.visible).length &&
      bars.every((b) => {
        const { percent } = c.skills.find((x) => x.name === b.name);
        return percent
          ? b.says === `${percent}%` && b.parts === 1 && Math.abs(b.share - percent / 100) < 0.01
          : !b.says && b.share === null;
      }),
    JSON.stringify(bars),
  );
  await type('education');
  ok('a word can open part of a section', (await text()) === stops[0].title);
  await type('exit');
  await closed(page);
  ok('exit returns to the map', true);
  await page.locator('#checkpoint-2').click();
  await page.keyboard.press('Escape');
  await closed(page);
  ok('Escape closes', true);
  await page.locator('#checkpoint-2').click();
  await page.waitForTimeout(250);
  await page.mouse.click(20, 400);
  await closed(page);
  ok('a click beside the popup closes it', true);

  for (let i = 0; i < stops.length; i++) {
    const land = page.locator('.land').nth(i);
    const look = () =>
      land.evaluate((e) => {
        const o = e.querySelector('.outline');
        const r = o?.getBoundingClientRect(); // an outline is only made once somebody points at its island
        return {
          w: e.getBoundingClientRect().width,
          line: !!o && getComputedStyle(o).visibility === 'visible' && +getComputedStyle(o).opacity > 0.9,
          inside: !!r && r.left >= 0 && r.right <= document.querySelector('.viewport').clientWidth,
        };
      });
    await page.mouse.move(5, 5);
    await page.evaluate((k) => {
      document.querySelectorAll('.land')[k].scrollIntoView({ block: 'center' });
    }, i);
    await page.waitForTimeout(320);
    const rest = await look();
    const spot = await land.evaluate((e) => {
      const r = e.querySelector('.level .top').getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height * 0.7];
    });
    await page.mouse.move(...spot);
    await page.waitForTimeout(380);
    const over = await look();
    await page.mouse.move(5, 5);
    await page.waitForTimeout(380);
    const after = await look();
    ok(
      `island ${i + 1} grows with an outline on hover`,
      over.w > rest.w * 1.05 && over.line && over.inside,
      JSON.stringify(over),
    );
    ok(`island ${i + 1} returns afterwards`, !rest.line && !after.line && Math.abs(after.w - rest.w) < 1);
  }
  for (const i of [0, 2, 5, 7]) {
    await page.evaluate((k) => document.querySelectorAll('.land')[k].scrollIntoView({ block: 'center' }), i);
    await page.waitForTimeout(150);
    ok(
      `the header marks island ${i + 1}`,
      await page.evaluate((title) => {
        const on = [...document.querySelectorAll('.quick [aria-current], .mail[aria-current]')];
        return on.length === 1 && title.startsWith(on[0].textContent || on[0].getAttribute('aria-label'));
      }, stops[i].title),
    );
  }
  for (const w of [1180, 1240, 1300, 1341]) {
    await page.setViewportSize({ width: w, height: 768 });
    ok(
      `the header stays on one line at ${w}`,
      await page.evaluate(
        () =>
          document.querySelector('.masthead').offsetHeight <= 65 &&
          [...document.querySelectorAll('.quick button')].every(
            (b) => b.offsetHeight <= 45 && b.scrollWidth <= b.offsetWidth,
          ) &&
          document.documentElement.scrollWidth <= innerWidth &&
          document.querySelector('.tools').getBoundingClientRect().right <= innerWidth,
      ),
    );
  }
  await page.setViewportSize({ width: 1366, height: 768 });
  ok(
    'the header lists every island once, without a second menu',
    (await page.locator('.quick button:visible, .mail:visible').count()) === stops.length &&
      (await page.locator('button[aria-label="Menu"]').isHidden()),
  );
  await page.locator('#checkpoint-8').click();
  await page.waitForSelector('.dossier');
  await page.waitForTimeout(300);
  ok(
    'the open island keeps its outline',
    await page.evaluate(
      () =>
        getComputedStyle(document.querySelector('.stop[data-open] .outline')).visibility === 'visible' &&
        document.querySelectorAll('.stop[data-open]').length === 1,
    ),
  );
  await page.locator('.close').click();
  await closed(page);
  const gap = () =>
    page.evaluate(
      () =>
        document.querySelector('#checkpoint-1').getBoundingClientRect().top -
        document.querySelector('.welcome').getBoundingClientRect().bottom,
    );
  await page.evaluate(() => {
    document.querySelector('.viewport').scrollTop = 0;
    document.querySelector('.welcome p').textContent = 'A much longer introduction. '.repeat(16);
  });
  await page.waitForTimeout(80);
  ok(
    'the map cannot slide inside its own frame',
    await page.evaluate(() => {
      const s = document.querySelector('.sizer');
      const a = s.scrollTop;
      s.scrollTop = 500;
      return (
        a === 0 &&
        s.scrollTop === 0 &&
        document.querySelector('.air').getBoundingClientRect().bottom <= s.getBoundingClientRect().bottom + 1
      );
    }),
  );
  ok('a long welcome text pushes the map down', (await gap()) >= 20, await gap());
  await page.locator('button[aria-label="Reset map position"]').click();
  ok('reset returns to the start', (await scroll()) === 0);
  await page.locator('button[aria-label="Zoom in"]').click();
  ok(
    'zoom in',
    await page.evaluate(() => {
      const v = document.querySelector('.viewport');
      return v.dataset.zoomed === 'in' && v.scrollWidth > v.clientWidth;
    }),
  );
  await page.locator('.viewport').focus();
  await page.keyboard.press('0');
  ok(
    '0 resets the zoom',
    (await page.evaluate(() => document.querySelector('.viewport').dataset.zoomed)) === 'fit',
  );
  await page.mouse.move(900, 600);
  await page.mouse.down();
  await page.mouse.move(900, 300, { steps: 5 });
  await page.mouse.up();
  ok(
    'dragging moves the map and opens nothing',
    (await scroll()) > 200 && (await page.locator('.dossier').count()) === 0,
  );
  await page.setViewportSize({ width: 1000, height: 768 });
  await page.locator('button[aria-label="Menu"]').click();
  ok('the menu lists every section', (await page.locator('.index-panel button').count()) === stops.length);
  await page.keyboard.press('Escape');
  ok('Escape closes the menu', await page.locator('.index-panel').isHidden());
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.waitForTimeout(200);
  const keep = await page.evaluate(() => {
    window.island = document.querySelector('.land .island');
    return document.querySelector('.viewport').scrollTop;
  });
  await turnTo(page, other);
  ok(
    'the other theme',
    await page.evaluate(
      ([other, canvas]) =>
        document.documentElement.dataset.theme === other &&
        getComputedStyle(document.body).backgroundColor === canvas,
      [other, CANVAS[other]],
    ),
  );
  ok(
    'the turn from day to night keeps the place, the islands and the keyboard where they were',
    await page.evaluate(
      (keep) =>
        document.querySelector('.viewport').scrollTop === keep &&
        window.island === document.querySelector('.land .island') &&
        /theme/.test(document.activeElement.ariaLabel),
      keep,
    ),
  );
  await page.reload();
  await page.waitForSelector('.label');
  ok(
    'the choice is remembered',
    (await page.evaluate(() => document.documentElement.dataset.theme)) === other,
  );
  ok('no errors on the long visit', !errors.length, errors.join(' | '));
  await context.close();

  /* the default theme is a setting; a visitor's own choice wins until the default changes */
  for (const [look, device, kept, want] of [
    ['light', 'dark', null, 'light'],
    ['dark', 'light', null, 'dark'],
    ['system', 'dark', null, 'dark'],
    ['system', 'light', null, 'light'],
    ['dark', 'light', 'light@dark', 'light'],
    ['dark', 'light', 'light', 'dark'],
    ['dark', 'light', 'light@light', 'dark'],
    ['light', 'light', 'dark', 'dark'],
    ['light', 'light', 'nonsense', 'light'],
  ]) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: device });
    const page = await context.newPage();
    await page.addInitScript(
      ([draft, kept]) => {
        globalThis.portfolioDraft = draft;
        if (kept) localStorage.setItem('theme', kept);
      },
      [{ ...c, map: { ...c.map, checkpoints: stops }, look: { theme: look } }, kept],
    );
    await page.goto(SITE);
    await page.waitForSelector('.label');
    const got = await page.evaluate(() => document.documentElement.dataset.theme);
    ok(`default ${look} on a ${device} device, remembered ${kept}: ${want}`, got === want, got);
    await context.close();
  }
  {
    // the network: every island is a machine of its own, and visitors who want less motion get none
    const { page, context } = await open(1366, 768);
    const nodes = await page
      .locator('.stop')
      .evaluateAll((l) =>
        l.map((s) =>
          [
            s.querySelector('.name').innerText.replace(/\s+/g, ' '),
            ...[...s.querySelectorAll('.node > span')].map((r) =>
              [...r.children].map((e) => e.innerText).join(' '),
            ),
          ].join('|'),
        ),
      );
    const want = stops.map((s, i) =>
      [
        `0${i + 1} / ${s.title.toUpperCase()}`,
        `HOST ${s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.local`,
        `IP 192.0.2.${i + 1}`,
        s.role && `TYPE ${s.role}`,
        'STATUS Online',
      ]
        .filter(Boolean)
        .join('|'),
    );
    ok(
      'every island shows its host, address, role and status',
      nodes.join() === want.join(),
      nodes.join('\n'),
    );
    ok('every island has a role of its own', new Set(stops.map((s) => s.role)).size === stops.length);
    const run = () =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((a) => a.playState === 'running' && a.effect.target.closest('.packets, .alive')).length,
      );
    await page.waitForTimeout(200);
    const before = await run();
    await page.locator('#checkpoint-1').click();
    await page.waitForTimeout(400);
    const during = await run();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
    ok(
      'packets and islands rest while a popup is open, and go on after it',
      before > 0 && during === 0 && (await run()) > 0,
      `${before} ${during}`,
    );
    await context.close();
    const calm = await open(1366, 768, { reducedMotion: 'reduce' });
    await calm.page.waitForTimeout(300);
    ok(
      'less motion: packets are shown, and nothing moves',
      await calm.page.evaluate(
        () =>
          document.getAnimations().every((a) => a.playState !== 'running') &&
          document.querySelectorAll('.packets [data-on] i').length >= 3,
      ),
    );
    await calm.page.locator(`button[aria-label="Switch to ${other} theme"]`).click();
    ok(
      'less motion: the theme changes at once',
      await calm.page.evaluate(
        (other) =>
          document.documentElement.dataset.theme === other &&
          !document.documentElement.hasAttribute('data-turning'),
        other,
      ),
    );
    await calm.context.close();
  }
  {
    /* the corner of the map, and the roles of the tagged places */
    const { page, errors, context } = await open(1366, 768);
    const hint = () => page.evaluate(() => getComputedStyle(document.querySelector('.scroll-hint')).opacity);
    const progress = () => page.evaluate(() => document.querySelector('.progress').textContent);
    ok(
      'the first screen says that the map scrolls',
      (await hint()) === '1' && (await progress()) === '01 / 08',
    );
    await page.evaluate(() => document.querySelectorAll('.land')[2].scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(700);
    ok('the hint is gone once somebody has scrolled', (await hint()) === '0', await hint());
    ok('the corner shows which island is on screen', (await progress()) === '03 / 08', await progress());
    ok(
      'it is the one the header marks',
      (await page.locator('.quick [aria-current]').innerText()) === stops[2].title,
    );
    await page.evaluate(() => (document.querySelector('.viewport').scrollTop = 0));
    await page.waitForTimeout(600);
    ok('the hint does not come back', (await hint()) === '0');
    const seen = (i) =>
      page.evaluate(
        (i) =>
          [...document.querySelectorAll(`.stop:nth-child(${i}) .role`)].filter((r) =>
            r.checkVisibility({ visibilityProperty: true }),
          ).length,
        i,
      );
    ok('roles are hidden at first', (await seen(1)) === 0);
    const middle = (what, n = 0) =>
      page.evaluate(
        ([what, n]) => {
          const r = document.querySelectorAll(what)[n].getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2];
        },
        [what, n],
      );
    await page.mouse.move(...(await middle('.land')));
    await page.waitForTimeout(400);
    ok('pointing at the island alone shows none', (await seen(1)) === 0);
    await page.mouse.move(...(await middle('.reach')));
    await page.waitForTimeout(250);
    ok('pointing at a building shows its role, and only that one', (await seen(1)) === 1);
    const sign = await middle('.tag :not(.role) > rect');
    await page.mouse.move(...sign);
    await page.waitForTimeout(450);
    ok('so does its sign, which stays under the pointer', (await seen(1)) === 1);
    await page.mouse.click(...sign);
    ok('a press there opens the island', await page.waitForSelector('.dossier').then(() => true));
    await page.keyboard.press('Escape');
    await closed(page);
    await page.mouse.move(5, 5);
    await page.locator('#checkpoint-1').focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(350);
    ok('the keyboard shows the roles of an island', (await seen(1)) === 2, await seen(1));
    ok('no errors around the corner', !errors.length, errors.join(' | '));
    await context.close();
    const phone = await open(390, 844);
    ok(
      'phones keep the corner small',
      await phone.page.evaluate(
        () =>
          !document.querySelector('.scroll-hint') &&
          getComputedStyle(document.querySelector('.progress')).display === 'none',
      ),
    );
    await phone.context.close();
  }
  {
    // before the program runs: a dark phone must not flash white
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    const page = await context.newPage();
    await page.route('**/*.js', (r) => r.abort());
    await page.goto(SITE);
    const want = c.look?.theme === 'light' ? 'light' : 'dark';
    ok(
      'a shared link shows a name, a text and a picture',
      await page.evaluate(async () => {
        const m = (n) => document.querySelector(`meta[property="og:${n}"]`)?.content ?? '';
        const r = await fetch(new URL(m('image')).pathname);
        return (
          m('title') &&
          m('description') &&
          r.ok &&
          /image\/jpeg/.test(r.headers.get('content-type')) &&
          !/%[A-Z]+%/.test(document.head.innerHTML)
        );
      }),
    );
    ok(
      'the first paint already has the right theme',
      (await page.evaluate(() => getComputedStyle(document.body).backgroundColor)) === CANVAS[want],
    );
    await context.close();
  }
  {
    const { page, context } = await open(1366, 768);
    ok(
      'every island has its own scenes joined by fibre, and buildings have windows',
      await page.evaluate(() => {
        const l = [...document.querySelectorAll('.stop .island')];
        return (
          l.every((e) => e.querySelector('.glint') && e.querySelectorAll('.thing').length >= 4) &&
          l.filter((e) => e.querySelector('.glass') && e.querySelector('.lit')).length >= 6
        );
      }),
    );
    if (first === 'dark') await turnTo(page, 'light');
    const lamp = () => page.evaluate(() => getComputedStyle(document.querySelector('.lit')).fill);
    const day = await lamp();
    await turnTo(page, 'dark');
    ok(
      'windows light up at night',
      day === 'rgb(134, 183, 189)' && (await lamp()) === 'rgb(240, 201, 135)',
      await lamp(),
    );
    await context.close();
  }
  /* credentials and write-ups, with made-up entries in place of the real ones */
  const pic = 'projects/personal-atlas.jpg';
  const w = {
    platform: null,
    level: 'none',
    date: null,
    link: null,
    summary: null,
    body: null,
    tags: [],
    gallery: [],
    visible: true,
  };
  const k = {
    issuer: null,
    date: null,
    credentialId: null,
    link: null,
    description: null,
    file: null,
    visible: true,
  };
  const made = {
    ...c,
    map: { ...c.map, checkpoints: c.map.checkpoints.map((s) => ({ ...s, visible: true })) },
    writeups: [
      {
        ...w,
        id: 'w1',
        title: 'First lab',
        level: 'Medium',
        body: '#Goal\n- one\n- two\n\n[screenshot 1]\n\n```\nls -la\n\n  # a comment, **not bold**\n```\n\n# Fix\n> a tip\n1. a\n2. b',
        gallery: [
          { file: pic, alt: 'Placed' },
          { file: 'favicon.png', alt: '' },
        ],
      },
      {
        ...w,
        id: 'w2',
        title: 'A blog',
        kind: 'Blog',
        body: '#Steps\n-download it\n- install it\n-enjoy\n\nNmap:\n-p the ports\n-sV the versions\n-script one of its scripts\n\n```\n-not a list\n```',
      },
      { ...w, id: 'w3', title: 'Elsewhere', kind: 'Notes', link: 'https://example.com/notes' },
    ],
    achievements: [
      {
        ...k,
        id: 'a1',
        title: 'With a picture',
        kind: 'Award',
        result: '1st place',
        issuer: 'Someone',
        file: pic,
      },
      { ...k, id: 'a2', title: 'Only words', kind: 'Certificate', description: 'Took part.' },
      {
        ...k,
        id: 'a3',
        title: 'A document',
        kind: 'Certificate',
        file: 'uploads/x.pdf',
        link: 'https://example.com/v',
      },
    ],
  };
  for (const [size, w, h] of [SIZES[0], SIZES[4]]) {
    const context = await browser.newContext({
      viewport: { width: w, height: h },
      hasTouch: w < 900,
      isMobile: w < 900,
    });
    const page = await context.newPage();
    const t = (n) => `${size}: ${n}`;
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((d) => {
      globalThis.portfolioDraft = d;
    }, made);
    await page.goto(SITE);
    await page.waitForSelector('.label');
    const fits = () =>
      page.evaluate(() => {
        const box = document.querySelector('.content');
        return (
          box.scrollWidth <= box.clientWidth &&
          ![...box.querySelectorAll('button, .links a')].some((e) => {
            const r = e.getBoundingClientRect();
            // rounded: while the popup slides in, 40 can read as 39.99
            return r.width && (Math.round(r.height) < 40 || Math.round(r.width) < 40);
          })
        );
      });
    const cards = () =>
      page
        .locator('.entries h3')
        .allTextContents()
        .then((l) => l.join());
    const at = (id) => page.locator(`#checkpoint-${made.map.checkpoints.findIndex((s) => s.id === id) + 1}`);
    await at('writeups').click();
    await page.waitForSelector('.entries');
    ok(
      t('write-ups are cards'),
      (await cards()) === 'First lab,A blog,Elsewhere' && (await fits()),
      await cards(),
    );
    await page.getByRole('button', { name: /^Blogs/ }).click();
    ok(t('the filter keeps one kind'), (await cards()) === 'A blog');
    await page.getByRole('button', { name: /^All/ }).click();
    const out = page.getByRole('link', { name: 'Elsewhere' });
    ok(
      t('one that lives elsewhere leads there'),
      (await out.getAttribute('href')) === 'https://example.com/notes' &&
        (await out.getAttribute('rel')) === 'noopener noreferrer',
    );
    await page.getByRole('button', { name: 'First lab' }).click();
    await page.waitForSelector('.article');
    const read = await page.evaluate(() => {
      const q = (s) => [...document.querySelectorAll(`.written ${s}`)];
      return {
        title: document.querySelector('.dossier h2').textContent,
        focus: document.activeElement.id,
        top: document.querySelector('.content').scrollTop,
        heads: q('h4')
          .map((e) => e.textContent)
          .join(),
        lists: q('li').length,
        quote: q('blockquote').length,
        code: q('pre')[0].textContent,
        order: [...document.querySelector('.written').children].map((e) => e.tagName).join(),
      };
    });
    ok(
      t('a write-up opens for reading'),
      read.title === 'First lab' && read.focus === 'dossier-title' && !read.top && (await fits()),
      JSON.stringify(read),
    );
    ok(
      t('headings, lists, tips and code are shown as meant'),
      read.heads === 'Goal,Fix' &&
        read.lists === 4 &&
        read.quote === 1 &&
        read.code === 'ls -la\n\n  # a comment, **not bold**',
      JSON.stringify(read),
    );
    ok(
      t('a screenshot stands where the text asks, the others at the end'),
      read.order === 'H4,UL,FIGURE,PRE,H4,BLOCKQUOTE,OL,FIGURE',
      read.order,
    );
    await page.getByRole('button', { name: 'See also: A blog' }).click();
    ok(t('leads on to another'), (await page.locator('.dossier h2').textContent()) === 'A blog');
    const dashes = await page.evaluate(() => ({
      items: [...document.querySelectorAll('.written ul')].map((l) =>
        [...l.children].map((i) => i.textContent),
      ),
      text: document.querySelector('.written p').innerText,
      code: document.querySelector('.written pre').textContent,
    }));
    ok(
      t('a list needs no space after its dash, and options of a command keep theirs'),
      JSON.stringify(dashes.items) === '[["download it","install it","enjoy"]]' &&
        dashes.text === 'Nmap:\n-p the ports\n-sV the versions\n-script one of its scripts' &&
        dashes.code === '-not a list',
      JSON.stringify(dashes),
    );
    await page.getByRole('button', { name: 'Show all' }).click();
    ok(
      t('back at the cards, where you were'),
      (await cards()) === 'First lab,A blog,Elsewhere' &&
        (await page.evaluate(() => document.activeElement.textContent)) === 'First lab',
    );
    await page.keyboard.press('Escape');
    await closed(page);
    await at('credentials').click();
    await page.waitForSelector('.entries');
    const go = await page.locator('.entries .go').allTextContents();
    ok(
      t('a certificate is only promised where there is one'),
      go.map((g) => g.replace(/ →$/, '')).join() === 'View certificate,See details,View certificate' &&
        (await fits()),
      go.join(),
    );
    await page.getByRole('button', { name: 'With a picture' }).click();
    await page.waitForSelector('.article');
    await page.waitForFunction(() => document.querySelector('.paper-proof img')?.naturalWidth);
    ok(
      t('the certificate opens large, with its facts'),
      (await page.locator('.paper-proof img').boundingBox()).width > Math.min(280, w * 0.6) &&
        /Result1st place/.test(await page.locator('.proof .rows').textContent()) &&
        (await fits()),
    );
    await page.getByRole('button', { name: 'Show all' }).click();
    await page.getByRole('button', { name: 'A document' }).click();
    ok(
      t('a document has a button, and can be verified'),
      (await page.getByRole('link', { name: 'Open the certificate' }).count()) === 1 &&
        (await page.getByRole('link', { name: 'Verify at example.com' }).count()) === 1 &&
        !(await page.locator('.paper-proof').count()),
    );
    ok(t('no errors there'), !errors.length, errors.join());
    await context.close();
  }

  /* contrast of the words that matter, in both themes */
  for (const theme of ['light', 'dark']) {
    const v = await open(1366, 768);
    if (theme !== first) await turnTo(v.page, theme);
    const ratios = await v.page.evaluate(() => {
      const css = getComputedStyle(document.documentElement);
      const lum = (n) => {
        const x = css.getPropertyValue(n).trim().slice(1);
        const f = x.length === 3 ? [...x].map((d) => d + d).join('') : x;
        const [r, g, b] = [0, 2, 4]
          .map((i) => parseInt(f.slice(i, i + 2), 16) / 255)
          .map((u) => (u <= 0.03928 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return [
        ['--ink', '--canvas'],
        ['--soft', '--canvas'],
        ['--soft', '--sunken'],
        ['--accent', '--canvas'],
        ['--accent', '--sunken'],
        ['--on-solid', '--solid'],
        ['--on-solid', '--solid-hot'],
        ['--ink', '--tag'],
        ['--soft', '--field'],
        ['--accent', '--field'],
        ['--accent', '--raised'],
        ['--soft', '--raised'],
        ['--here', '--band'],
      ].map(([a, b]) => {
        const [p, q] = [lum(a), lum(b)].sort((x, y) => y - x);
        return [`${a} on ${b}`, (p + 0.05) / (q + 0.05)];
      });
    });
    ratios.forEach(([n, r]) => ok(`${theme}: ${n}`, r >= 4.5, r.toFixed(2)));
    await v.context.close();
  }
  /* slow fonts: the stand-in letters must not move the page when the real ones arrive */
  for (const [w, h] of [
    [1366, 768],
    [390, 844],
  ]) {
    const context = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await context.newPage();
    await page.route('**/*.woff2', async (r) => {
      await new Promise((d) => setTimeout(d, 700));
      await r.continue().catch(() => 0);
    });
    await page.addInitScript(() => {
      window.shift = 0;
      new PerformanceObserver((l) =>
        l.getEntries().forEach((e) => {
          window.shift += e.value;
        }),
      ).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(SITE);
    await page.waitForTimeout(500);
    const shift = await page.evaluate(() => window.shift);
    ok(`${w}: nothing jumps when the fonts arrive`, shift < 0.02, shift);
    await context.close();
  }
  const touch = await open(390, 844);
  await touch.page
    .locator('.land')
    .first()
    .evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await touch.page.mouse.move(195, 420);
  await touch.page.waitForTimeout(300);
  ok(
    'touch screens get no hover growth',
    await touch.page.evaluate(() => getComputedStyle(document.querySelector('.land')).transform === 'none'),
  );
  await touch.context.close();
  const calm = await open(1366, 768, { reducedMotion: 'reduce' });
  await calm.page.locator('#checkpoint-1').click();
  await calm.page.locator('.close').click();
  await closed(calm.page);
  ok('works with reduced motion', !calm.errors.length);
  await calm.context.close();

  console.log(`${good} passed, ${bad} failed`);
  await browser.close();
  server?.kill();
  process.exit(bad ? 1 : 0);
})();
