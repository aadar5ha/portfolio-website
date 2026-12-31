# Changing the design

Text, pictures and the order of the islands are changed in the dashboard. This page is for the look.

| Part | Where |
| --- | --- |
| Colours of both themes, and type | top of `src/styles/base.css` |
| Which theme opens first | `DEFAULT` in `src/hooks/useTheme.ts`, and `data-theme` in `index.html` |
| Header, menu and Download CV | `src/components/Header.tsx` |
| Islands: shape, hills, lakes, woods, buildings, place names | `ISLANDS` in `src/map/geography.ts`, then `npm run terrain` |
| Where islands and their names sit | `src/map/layout.ts` |
| Ground colours of each island | `.biome-*` in `src/styles/map.css` |
| How the layers are cut and drawn | `scripts/build-terrain.ts`, `src/map/Island.tsx` |
| Panels: layouts | `src/components/sections.tsx`, `src/styles/dossier.css` |
| Panels: words visitors can type | `WORDS` and `HELP` in `src/components/useShell.tsx` |
| Browser tab icon | `public/favicon.png` and `public/apple-touch-icon.png` |
| The dashboard | `admin/admin.css` |

**The rules behind it:** light falls from the upper left; ground colours stay muted; signal green belongs to the circuits and to things you can press; nothing moves unless a visitor does something.

**A new content field:** add a line to `cms/schema.ts`, add it to the type below, then show it in `src/components/sections.tsx`. The dashboard's form and the checks follow by themselves.

**Trying a change:** `npm run dev` on your computer. A push to `site` goes live, so work on another branch until you are happy.
