# Changing the design

Text, pictures and the order of the islands are changed in the dashboard. This page is for the look.

| Part | Where |
| --- | --- |
| Colours and type | top of `src/styles/base.css` |
| Terminal: layouts | `src/components/sections.tsx`, `src/styles/dossier.css` |
| Terminal: the command shown at the top and its note | `COMMANDS` in `src/components/Dossier.tsx` |
| Terminal: words visitors can type | `WORDS`, `QUICK` and `HELP` in `src/components/Shell.tsx` |
| Islands: shape, rivers, woods, peaks, place names | `ISLANDS` in `src/map/geography.ts`, then `npm run terrain` |
| Where islands sit | `PLACED` in the same file, then `npm run terrain` |
| Ground colours, and how layers are drawn | `src/styles/map.css`, `src/map/layers.tsx`, `src/map/Landmarks.tsx` |
| Rings, circuit traces and addresses around the islands | `src/map/Signals.tsx`, colours under "the network" in `map.css` |
| What slow devices leave out | `data-lite`: set in `src/main.tsx`, styled in `src/styles/night.css` |
| Night theme | `src/styles/night.css`; the map's night colours follow the day colours |
| Browser tab icon | `public/favicon.png` and `public/apple-touch-icon.png` |
| The dashboard | `admin/admin.css` |

**A new content field:** add a line to `cms/schema.ts`, add it to the type below, then show it in `src/components/sections.tsx`. The dashboard's form and the checks follow by themselves.

**Trying a change:** `npm run dev` on your computer. A push to `site` goes live, so work on another branch until you are happy.
