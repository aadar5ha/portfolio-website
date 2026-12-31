/* Cuts the islands of src/map/geography.ts into layers and draws the contour lines behind them.  Run: npm run terrain */
import { writeFileSync } from 'node:fs';
import { ISLANDS } from '../src/map/geography.ts';
import { drawChart } from './terrain/chart.ts';
import { compact } from './terrain/compact.ts';
import { buildIsland } from './terrain/island.ts';

const save = (name: string, text: string, note = '') => {
  writeFileSync(new URL(`../src/map/generated/${name}`, import.meta.url), text);
  console.log(`${name} ${(text.length / 1024).toFixed(0)} KB${note}`);
};

const islands = ISLANDS.map(buildIsland);
const layers = islands.map((island) => island.levels.length).join(', ');
save('terrain.json', JSON.stringify(islands, compact), ` · ${layers} layers`);
save('contours.svg', drawChart());
