import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fingerprint } from './cms/content.ts';
import type { Content } from './cms/schema.ts';

const content = JSON.parse(readFileSync(new URL('./content/site.json', import.meta.url), 'utf8')) as Content;
const { profile } = content;
const dark = content.look?.theme === 'dark';
const home = (
  JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { homepage: string }
).homepage;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const page = (p: string) => new URL(p, import.meta.url).pathname;

// The website and the dashboard are separate pages: visitors never download dashboard code.
// A relative base lets the built site run from any folder or host.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'content-in-html', // the name and short biography, for the browser tab, search engines and link previews
      transformIndexHtml: (html) =>
        html
          .replace('%THEME%', dark ? 'dark' : 'light')
          .replace('%CANVAS%', dark ? '#0b1317' : '#f4f6f3')
          .replaceAll('%HOME%', home)
          .replaceAll('%NAME%', esc(profile.fullName))
          .replaceAll('%TITLE%', esc(profile.tabTitle ?? profile.displayName))
          .replaceAll(
            '%ABOUT%',
            esc(
              profile.shortBio ??
                `The portfolio of ${profile.fullName}, explored as a map of floating islands.`,
            ),
          ),
    },
    {
      name: 'first-theme', // the same choice as src/hooks/useTheme.ts, made before anything is painted: a dark phone never sees a white flash
      transformIndexHtml: (_, { path }) =>
        path !== '/index.html'
          ? []
          : [
              {
                tag: 'script',
                injectTo: 'head-prepend' as const,
                children: `(function(d,v){try{v=(localStorage.getItem('theme')||'').split('@')}catch(e){v=[]}document.documentElement.dataset.theme=/^(light|dark)$/.test(v[0])&&(v[1]||'light')===d?v[0]:d!=='system'?d:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'})('${content.look?.theme ?? 'light'}')`,
              },
            ],
    },
    {
      name: 'preload-fonts', // the browser fetches the three fonts of the first screen together with the styles, not after them
      transformIndexHtml: {
        order: 'post',
        handler: (_, { path, bundle }) =>
          path !== '/index.html'
            ? []
            : Object.keys(bundle ?? {})
                .filter((f) =>
                  /\/(space-grotesk-latin|inter-latin|jetbrains-mono-latin)-(wght|400)-normal/.test(f),
                )
                .map((f) => ({
                  tag: 'link',
                  attrs: { rel: 'preload', href: `./${f}`, as: 'font', type: 'font/woff2', crossorigin: '' },
                  injectTo: 'head' as const,
                })),
      },
    },
    {
      name: 'version', // lets the dashboard check that this exact content is live
      async generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'version.json',
          source: JSON.stringify({
            content: await fingerprint(content),
            commit: process.env.CF_PAGES_COMMIT_SHA ?? null,
          }),
        });
      },
    },
    {
      name: 'private-dashboard', // the dashboard's pages move into the server code, so they have no public address at all
      closeBundle() {
        const dir = page('./dist/admin');
        if (!existsSync(`${dir}/index.html`)) return;
        writeFileSync(
          page('./cms/server/pages.generated.json'),
          JSON.stringify({
            dashboard: readFileSync(`${dir}/index.html`, 'utf8'),
            preview: readFileSync(`${dir}/preview.html`, 'utf8'),
          }),
        );
        rmSync(dir, { recursive: true });
      },
    },
  ],
  build: {
    target: 'es2022',
    modulePreload: { polyfill: false },
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: [
        page('./index.html'),
        ...(existsSync(page('./admin/index.html'))
          ? [page('./admin/index.html'), page('./admin/preview.html')]
          : []),
      ],
    },
  },
});
