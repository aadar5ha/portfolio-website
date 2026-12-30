<div align="center">

# aadar5ha

**A portfolio you explore as a map of floating islands.**

[**Visit the website →**](https://www.aadarsha-neupane.com.np)

<img src="docs/images/map-night.jpg" alt="The map at night: floating islands joined by a lit rope bridge, under a moon and stars" width="100%">

</div>

Six islands, one path. Each island opens a terminal window with one part of the story: about me, experience, skills and projects, credentials, documentation and contact.

| Day | Terminal |
| --- | --- |
| <img src="docs/images/map-day.jpg" alt="The same map by day, with a sun and bright islands"> | <img src="docs/images/terminal.jpg" alt="A terminal window showing skills and projects, with a command line at the bottom"> |

## Highlights

- **The map is the navigation.** Scroll, drag, zoom or use the keyboard. Quick links are there for visitors in a hurry.
- **A command line that works.** Type `ls`, `cat about-me.txt` or `help`. Every command has a plain-English note, so nobody needs to know Linux.
- **Drawn in code.** Islands, rivers, forests and peaks are SVG, generated from a short description of each island.
- **Night and day.** The sun and moon are the switch.
- **A private dashboard.** Everything can be edited, previewed and published from the browser.
- **For everyone.** Keyboard and screen-reader support, reduced motion, and a layout of its own for phones.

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
| `npm run test:browser` | Uses the dashboard in a real browser. First: `npm i --no-save playwright && npx playwright install chromium` |

## Where things are

| Folder | What is in it |
| --- | --- |
| `content/site.json` | Everything visitors read. The dashboard writes it. |
| `src/map` | The islands, bridges and sky |
| `src/components` | The terminal windows, command line, header and footer |
| `src/styles` | Colours, type and the night theme |
| `admin` | The dashboard's screens |
| `cms`, `functions` | Content rules, sign-in, drafts, files and publishing |
| `tests` | Automatic checks |

## Guides

- [Using the dashboard](docs/GUIDE.md): editing, files, backups and fixing mistakes
- [Setting it up](docs/SETUP.md): Cloudflare, GitHub keys and the domain
- [Changing the design](docs/DESIGN.md): colours, islands and the terminal

## Rights

© Aadarsha Neupane. All rights reserved. The design, map and artwork may not be copied or reused without permission. See [LICENSE](LICENSE).
