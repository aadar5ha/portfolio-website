/* Checks content/site.json before every build, so a mistake stops the build instead of reaching visitors.  Run: npm run check */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { clean, problems } from '../cms/content.ts';

// Filled in by the build; a new copy of the project starts with an empty one.
const pages = new URL('../cms/server/pages.generated.json', import.meta.url);
if (!existsSync(pages)) writeFileSync(pages, JSON.stringify({ dashboard: '', preview: '' }));

const raw = readFileSync(new URL('../content/site.json', import.meta.url), 'utf8');
const content = clean(JSON.parse(raw));
const errors = problems(content).map((p) => `${p.where}: ${p.message}`);
for (const [, f] of raw.matchAll(/"((?:uploads|projects)\/[^"]+\.[a-z]+)"/g))
  if (!existsSync(new URL(`../public/${f}`, import.meta.url))) errors.push(`public/${f} does not exist`);
if (errors.length) {
  console.error(`Please fix content/site.json:\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log('Content check passed.');
