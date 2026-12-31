import { useCallback, useState } from 'react';
import { look } from '../data';

type Theme = 'light' | 'dark';
/** What a first-time visitor sees: chosen in the dashboard under Settings. */
const DEFAULT = look?.theme ?? 'light';
const KEY = 'theme';
const first = (): Theme =>
  DEFAULT === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : DEFAULT;
const apply = (t: Theme) => {
  document.documentElement.dataset.theme = t;
  document
    .querySelector('meta[name=theme-color]')
    ?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--canvas').trim());
};
/** A visitor's choice is kept as "dark@light": dark, made while light was the default. A new default starts everyone afresh, so the owner sees it at once too. */
const stored = (): Theme => {
  try {
    const [t, made = 'light'] = (localStorage.getItem(KEY) ?? '').split('@');
    return (t === 'light' || t === 'dark') && made === DEFAULT ? t : first();
  } catch {
    return first();
  }
};

/** Light or dark. The visitor's last choice is remembered in their own browser. */
export function useTheme() {
  const [theme, set] = useState<Theme>(() => {
    const t = stored();
    apply(t);
    return t;
  });
  const toggle = useCallback(
    () =>
      set((t) => {
        const next = t === 'light' ? 'dark' : 'light';
        apply(next);
        try {
          localStorage.setItem(KEY, `${next}@${DEFAULT}`);
        } catch {
          /* storage unavailable: the choice lasts for this visit */
        }
        return next;
      }),
    [],
  );
  return { theme, toggle };
}
