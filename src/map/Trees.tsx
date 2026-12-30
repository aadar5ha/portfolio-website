/** Woods, drawn as a few large shapes instead of four elements per tree. That keeps the page light on slow devices. */
type Tree = readonly [x: number, y: number, scale: number, conifer: number];
/** Start point, then relative steps, so each piece can be scaled and moved as text. */
const PIECES = {
  cast: [[-4, 0, 'c0-3.7 18-3.7 18 0s-18 3.7-18 0'], [-4, 0, 'c0-3.7 18-3.7 18 0s-18 3.7-18 0']],
  trunk: [[0, 0, 'v-5'], [0, 0, 'v-4']],
  c: [null, [0, -21, 'l-6.5 17.5c3.5 1 9.5 1 13 0z']], cs: [null, [0, -21, 'l6.5 17.5c-2 .5-4 .8-5.5 .8z']],
  b: [[-1, -4, 'c-6 1-8-4-5-7-1-5 6-7 9-4 5 0 6 6 3 8-1 3-4 4-7 3z'], null], bs: [[3, -15, 'c5 0 6 6 3 8-1 3-4 4-7 3 5-2 6-6 4-11z'], null],
} as const;
const round = (n: number) => Math.round(n * 10) / 10;
const draw = (piece: keyof typeof PIECES, trees: readonly Tree[]) => trees.map(([x, y, s, conifer]) => {
  const p = PIECES[piece][conifer ? 1 : 0];
  return p ? `M${round(x + p[0] * s)} ${round(y + p[1] * s)}${p[2].replace(/-?\d*\.?\d+/g, (n) => { const v = round(+n * s); return v < 0 ? `${v}` : ` ${v}`; })}` : '';
}).join('');
/** Trees that overlap go to different layers, so the nearer one still covers the one behind it. */
function layers(trees: readonly Tree[]) {
  const out: Tree[][] = [];
  for (const t of trees) {
    const over = (o: Tree) => Math.abs(o[0] - t[0]) < 8.5 * (o[2] + t[2]) && t[1] - o[1] < 22 * t[2] && o[1] - t[1] < 22 * o[2];
    let i = out.length; while (i > 0 && !out[i - 1].some(over)) i--;
    (out[i] ??= []).push(t);
  }
  return out;
}
export const Trees = ({ of }: { of: readonly Tree[] }) => <>{layers(of).map((l, i) => (Object.keys(PIECES) as (keyof typeof PIECES)[]).map((k) => { const d = draw(k, l); return d && <path key={`${k}${i}`} className={k} d={d} />; }))}</>;
