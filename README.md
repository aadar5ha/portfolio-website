# aadar5ha portfolio

A portfolio you explore as a map of floating islands, with a private dashboard to edit it.

- **First time:** [docs/SETUP.md](docs/SETUP.md)
- **Every day, backups, mistakes:** [docs/GUIDE.md](docs/GUIDE.md)

## How it fits together

```
You → /admin (dashboard) → server functions on Cloudflare
                             ├─ D1 database: sessions, drafts, publish history
                             ├─ KV storage: uploaded files, private
                             └─ Publish: one commit to GitHub → Cloudflare rebuilds → visitors
Visitors → plain files. No database, no login, no dashboard code.
```

Why a server part: a browser cannot keep a secret. The key that writes to GitHub has to stay somewhere visitors cannot look, and private drafts cannot be in a public repository.

| Folder | What is in it |
| --- | --- |
| `content/site.json` | Everything visitors read. The dashboard writes it. |
| `public/uploads/` | Published files. The dashboard manages them. |
| `src/` | The website: map, popups, styles |
| `admin/` | The dashboard's screens |
| `cms/schema.ts` | Every field, described once. Forms, checks and types follow from it. |
| `cms/content.ts` | Cleaning and checking content; what is public and what is not |
| `cms/server/`, `functions/` | Sign-in, drafts, files, publishing |
| `tests/` | Automatic checks |

Services used, all with free plans: GitHub (code and sign-in), Cloudflare Pages, D1 and KV. In the browser: React. Nothing else.

## Security

- Sign-in is GitHub's own, limited to one account number. There is no password to leak.
- The session cookie cannot be read by scripts, lasts 12 hours, and only its fingerprint is stored.
- Every request under `/api` checks the session. Every change also checks where it came from and a key only the dashboard has.
- The dashboard's pages have no public address; the server gives them out after sign-in.
- All content is rebuilt field by field on the server. Text is never treated as HTML. Files are recognised by their contents; SVG and HTML are refused.
- Hidden entries and unpublished files never leave Cloudflare.

## On your computer

Needs [Node.js](https://nodejs.org) 22 or newer.

| Command | What it does |
| --- | --- |
| `npm install` | Once, after downloading |
| `npm run dev` | The website while you work on it |
| `npm run build` | Checks everything and builds into `dist` |
| `npm test` | Tests the server on your computer with an empty database. Build first. Nothing real is touched. |
| `npm run test:browser` | Uses the dashboard in a real browser. Needs `npm i --no-save playwright && npx playwright install chromium` |

## Changing the design

| Part | Where |
| --- | --- |
| Colours and type | top of `src/styles/base.css` |
| The terminal popup | `src/components/Dossier.tsx` (its commands and their notes are at the top), `src/components/Shell.tsx` (the words visitors can type), `src/components/sections.tsx`, `src/styles/dossier.css` |
| Islands: shape, rivers, woods, peaks, place names | `ISLANDS` in `src/map/geography.ts`, then `npm run terrain` |
| Where islands sit | `PLACED` in the same file, then `npm run terrain` |
| Ground colours; how layers are drawn | `src/styles/map.css`, `src/map/layers.tsx`, `src/map/Landmarks.tsx` |
| Night theme | `src/styles/night.css`; the map's night colours follow the day colours |
| The dashboard | `admin/admin.css` |

**A new field:** add a line to `cms/schema.ts`, add it to the type below, then show it in `src/components/sections.tsx`.
