/* Writes the paths as short as they can be, because every visitor downloads them. */

/** The same path written as steps from point to point, which is shorter. Counted in tenths, so no rounding error builds up. */
export const short = (d: string) => {
  let x = 0;
  let y = 0;
  let out = '';
  for (const [, c, rest] of d.matchAll(/([MLZ])([^MLZ]*)/g)) {
    if (c === 'Z') {
      out += 'z';
      continue;
    }
    const [nx, ny] = rest
      .trim()
      .split(' ')
      .map((v) => Math.round(+v * 10));
    const t = (v: number) => String(v / 10).replace(/^(-?)0\./, '$1.');
    if (c === 'M') out += `M${t(nx)} ${t(ny)}`;
    else {
      const a = t(nx - x);
      const b = t(ny - y);
      out += `${/l[^Mz]*$/.test(out) ? (a[0] === '-' ? '' : ' ') : 'l'}${a}${b[0] === '-' ? '' : ' '}${b}`;
    }
    x = nx;
    y = ny;
  }
  return out;
};
/** Trees and pads: from dot to dot, top to bottom. */
export const dots = (d: string) => {
  let x = 0;
  let y = 0;
  let out = '';
  const t = (v: number) => String(v / 10).replace(/^(-?)0\./, '$1.');
  for (const [a, b] of [...d.matchAll(/M(\S+) ([^h]+)h/g)]
    .map((m) => [Math.round(+m[1] * 10), Math.round(+m[2] * 10)])
    .sort((p, q) => p[1] - q[1] || p[0] - q[0])) {
    out += `m${t(a - x)}${b < y ? '' : ' '}${t(b - y)}h.1`;
    x = a + 1;
    y = b;
  }
  return out;
};

/** For JSON.stringify: shortens every path it meets and leaves the rest alone. Paths with curves are short already. */
export const compact = (_: string, value: unknown) => {
  if (typeof value !== 'string' || !/^M[-.\d]/.test(value) || value.includes('q')) return value;
  return value.includes('h') ? dots(value) : short(value);
};
