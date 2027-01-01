import { useCallback, useState } from 'react';
import { flushSync } from 'react-dom';
import { look } from '../data';
import { lessMotion } from '../scroll';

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

/** The last choice, also while the picture is still turning. */
let wanted: Theme;
let turned = 0;
/**
 * Day turns to night, or back: the browser fades from a picture of the old theme to the living page, so nothing is built anew, scrolled or stopped.
 * `data-turning` lets the header go first and the lamps come on last (alive.css). Without support for it, or with less motion, the theme simply changes.
 */
const turn = (change: () => void) => {
  if (!document.startViewTransition || lessMotion()) return change();
  const root = document.documentElement;
  root.dataset.turning = '';
  clearTimeout(turned);
  turned = window.setTimeout(() => delete root.dataset.turning, 1200);
  // a second press cuts the first fade short, which is no error
  document.startViewTransition(change).ready.catch(() => {});
};

/** Light or dark. The visitor's last choice is remembered in their own browser. */
export function useTheme() {
  const [theme, set] = useState<Theme>(() => {
    wanted = stored();
    apply(wanted);
    return wanted;
  });
  const toggle = useCallback(() => {
    const next = (wanted = wanted === 'light' ? 'dark' : 'light');
    turn(() => {
      apply(next);
      flushSync(() => set(next));
    });
    try {
      localStorage.setItem(KEY, `${next}@${DEFAULT}`);
    } catch {
      /* storage unavailable: the choice lasts for this visit */
    }
  }, []);
  return { theme, toggle };
}
