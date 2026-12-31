import { useCallback, useState } from 'react';

type Theme = 'light' | 'dark';
/** What a first-time visitor sees. Keep `data-theme` on <html> in index.html the same. */
const DEFAULT: Theme = 'light', KEY = 'theme';
const apply = (t: Theme) => {
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--canvas').trim());
};
const stored = (): Theme => { try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : DEFAULT; } catch { return DEFAULT; } };

/** Light or dark. The visitor's last choice is remembered in their own browser. */
export function useTheme() {
  const [theme, set] = useState<Theme>(() => { const t = stored(); apply(t); return t; });
  const toggle = useCallback(() => set((t) => {
    const next = t === 'light' ? 'dark' : 'light'; apply(next);
    try { localStorage.setItem(KEY, next); } catch { /* storage unavailable: the choice lasts for this visit */ }
    return next;
  }), []);
  return { theme, toggle };
}
