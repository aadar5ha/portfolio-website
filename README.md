<div align="center">

# aadar5ha

**A portfolio you explore as a map of eight islands.**

[**Visit the website →**](https://www.aadarsha-neupane.com.np)

<img src="docs/images/map.jpg" alt="The map: a layered terrain model of an island with a circuit board beneath it, next to the welcome text" width="100%">

</div>

Each island opens a panel with one part of the story: about me, services, skills, projects, experiences, credentials, write-ups and contact.

| Dark theme | Panel |
| --- | --- |
| <img src="docs/images/map-dark.jpg" alt="The same map in the dark theme"> | <img src="docs/images/panel.jpg" alt="The skills panel, with a bar for each skill"> |

## Highlights

- **The map is the navigation.** Scroll, drag, zoom or use the keyboard. Links and a menu are there for visitors in a hurry.
- **One network.** Every island is a machine with a host name, an address and a role. Glass fibre joins them, and data packets travel along it.
- **Every island has its own machinery.** A data centre in the cliff, a Linux lab, a robot workshop beside a gorge, a key vault in the mountain: small buildings on terraces cut for them.
- **Terrain on top, circuits underneath.** Every island is cut into contour layers from a short description, with a circuit layer below. All of it is SVG drawn by code.
- **A command line that works.** Type `ls`, `cat about` or `help` in any panel. Nobody needs to know Linux: everything is also a button.
- **Light on every device.** Only the packets move by themselves: the graphics chip carries them, only where they can be seen, and never for visitors who ask for less motion. No map library, and a layout of its own for phones, where panels fill the screen.
- **Light and dark.** The owner picks which one opens first; a visitor's own choice is remembered.
- **A private dashboard.** Everything can be edited, previewed and published from the browser.
- **For everyone.** Keyboard and screen-reader support, reduced motion and tested contrast.

## Built with

| Part | Tools |
| --- | --- |
| Website and dashboard | React, TypeScript, Vite, SVG and plain CSS |
| Server | Cloudflare Pages Functions, D1 and KV |
| Sign-in and publishing | GitHub OAuth and the GitHub API |

## How it works

```
Visitors ──────────────► ready-made files on Cloudflare Pages

Owner ──► /admin ──► server functions ──► private drafts and files (D1, KV)
                            │
                            └─ Publish ──► a commit to this repository ──► Cloudflare rebuilds the site
```

Visitors only receive ready-made files: no database, no cookies from this site, no dashboard code. The keys that can change the website stay on the server.

<details>
<summary><b>The dashboard</b></summary>
<br>
<img src="docs/images/dashboard.jpg" alt="The dashboard overview with counts, quick actions and a view of the website, using sample content" width="100%">
</details>

<details>
<summary><b>Security</b></summary>
<br>

- Sign-in is GitHub's own and limited to one account number. There is no password to leak.
- The session cookie cannot be read by scripts and lasts 12 hours. Only its fingerprint is stored.
- Every request to the dashboard's data checks the session. Every change also checks where it came from.
- Content is rebuilt field by field on the server, and typed text is never treated as HTML.
- Uploads are recognised by their contents. Hidden entries and unpublished files never reach this repository.

</details>

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/aadar5ha/portfolio-website.git
cd portfolio-website
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | The website while you work on it |
| `npm run build` | Checks the content and the code, then builds into `dist` |
| `npm test` | Tests the server with sample content and a stand-in for GitHub |
| `npm run test:site` | Opens every island at seven screen sizes in a real browser, after a build |
| `npm run test:browser` | Uses the dashboard in a real browser |
| `npm run format` | Lays out all code the same way |
| `npm run terrain` | Cuts the islands again after a change in `src/map/geography.ts` |

The two browser tests need this once: `npm i --no-save playwright && npx playwright install chromium`.

## Where things are

| Folder | What is in it |
| --- | --- |
| `content/site.json` | Everything visitors read. The dashboard writes it. |
| `src/map` | The islands and the map |
| `src/sections` | What each panel shows, one file per section |
| `src/components` | The popup, cards, command line, header and footer |
| `src/styles` | Colours, type and both themes, one file per part |
| `scripts/terrain` | Cuts and draws the islands |
| `admin` | The dashboard; its screens are in `admin/pages` |
| `cms`, `functions` | Content rules, sign-in, drafts, files and publishing |
| `tests` | Automatic checks |

## Guides

- [Using the dashboard](docs/GUIDE.md): editing, files, backups and fixing mistakes
- [Setting it up](docs/SETUP.md): Cloudflare, GitHub keys and the domain
- [Changing the design](docs/DESIGN.md): colours, islands and panels

## Rights

© Aadarsha Neupane. All rights reserved. The design, map and artwork may not be copied or reused without permission. See [LICENSE](LICENSE).
