# Changing the design

Text, pictures and the order of the islands are changed in the dashboard. This page is for the look.

| Part | Where |
| --- | --- |
| Colours of both themes | top of `src/styles/base.css` |
| Fonts, sizes, weights and spacing of all text | `src/styles/type.css`, and nowhere else |
| Which theme opens first | the dashboard, under Settings |
| Header, menu and CV button | `src/components/Header.tsx` |
| Islands: shape, hills, lakes, woods, buildings, solar roofs, turbines, domes, dishes, masts, place names | `ISLANDS` in `src/map/geography.ts`, then `npm run terrain` |
| Scenes: labs, halls, bridge, vault and the rest; which island has which, where, and how large | `things` in `src/map/geography.ts`, then `npm run terrain`. Each building gets a terrace cut for it |
| How a scene is drawn | `scripts/terrain/scenery.ts`, one entry for each; its colours under "the scenes" in `src/styles/islands.css`. Use class names no popup uses |
| Glowing paths, waterfall, gorge, and the two labels on an island with the role each shows when it is pointed at | `fibres`, `stream`, `rift` and `tags` in `src/map/geography.ts`, then `npm run terrain` |
| Nepal's flag on Sagarmatha | `src/map/Flag.tsx`, colours under `.flag` in `src/styles/islands.css` |
| Where islands and their names sit | `src/map/layout.ts` |
| Cables: route and bends | `src/map/routes.ts` |
| Packets: how many, how fast | `PACKETS` in `src/map/Cables.tsx`; colours of cables and packets under `.cable` and `.packets` in `src/styles/map.css` |
| Network roles an island starts with | `ROLES` in `cms/schema.ts`; change yours in the dashboard |
| Ground colours of each island | `.biome-*` in `src/styles/islands.css`: `--a` the shore and `--b` the summit by day, `--night` after dark |
| What moves on an island: turbines, mast lamps, windows, status lights, and the light around buildings at night | which ones: `scripts/terrain/alive.ts`, then `npm run terrain`; how they move: `src/styles/alive.css` |
| The turn from day to night | `turn` in `src/hooks/useTheme.ts`; its timing at the end of `src/styles/alive.css` |
| The scroll hint, the island counter and the map buttons | `src/map/AtlasMap.tsx`, and the end of `src/styles/map.css` |
| Glass, lit windows and other modern parts | their colours are below "the modern parts" in `src/styles/islands.css` |
| Contour lines behind the islands | `scripts/terrain/chart.ts`, then `npm run terrain` |
| The glow around each island, and the quiet places behind the words | `.glow` and `.quiet` in `src/styles/map.css` |
| How the layers are cut and drawn | `scripts/terrain/island.ts`, `src/map/terrain.ts`, `src/map/Island.tsx` |
| Panels: what each one shows | its own file in `src/sections`; styles in `src/styles/sections.css` |
| Panels: cards of Credentials and Write-ups | `src/components/Library.tsx`, `src/styles/library.css` |
| Panels: the window itself | `src/components/Dossier.tsx`, `src/styles/dossier.css` |
| Small line drawings on buttons | `src/components/Glyph.tsx` |
| Panels: words visitors can type | `WORDS` and `HELP` in `src/components/useShell.tsx` |
| Browser tab icon | `public/favicon.png` and `public/apple-touch-icon.png` |
| Picture shown when the website's address is shared | `public/link-preview.jpg`, 1200 × 630 |
| The dashboard | `admin/admin.css` |

**The rules for type:** Space Grotesk names things, Inter is read and pressed, JetBrains Mono is for numbers, addresses, dates, tags and commands, never for sentences. Three weights: 400, 500 and 600.

**The rules behind the look:** light falls from the upper left; ground colours stay muted; signal green belongs to the circuits and to things you can press; both themes show the same world, by day and by night; what moves by itself is small and slow (packets, turbines, lamps, a few windows), only changes `transform` or `opacity`, and rests off screen, behind a popup and for visitors who ask for less motion. The picture must be complete without any of it. Every building keeps one scale: a storey is about 10 units, so nothing looks larger than the houses beside it.

**A new content field:** add a line to `cms/schema.ts`, add it to the type below, then show it in the section's file in `src/sections`. The dashboard's form and the checks follow by themselves.

**Tidy code:** `npm run format` lays every file out the same way. `npm run build` also checks the types and finds names nobody uses.

**Trying a change:** `npm run dev` on your computer. A push to `site` goes live, so work on another branch until you are happy.
