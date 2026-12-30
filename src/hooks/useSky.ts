import { useCallback, useState } from 'react';

export type Sky = 'night' | 'day';
/** What a first-time visitor sees. Keep `data-sky` on <html> in index.html the same. */
const DEFAULT_SKY: Sky = 'night';
const KEY = 'atlas-theme';

const apply = (sky: Sky) => {
  document.documentElement.dataset.sky = sky;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--sky').trim());
};
const stored = (): Sky => { try { const v = localStorage.getItem(KEY); return v === 'day' || v === 'night' ? v : DEFAULT_SKY; } catch { return DEFAULT_SKY; } };

/** Day or night. The visitor's last choice is remembered in their own browser. */
export function useSky() {
  const [sky, set] = useState<Sky>(() => { const s = stored(); apply(s); return s; });
  const toggle = useCallback(() => set((s) => {
    const next = s === 'night' ? 'day' : 'night';
    apply(next);
    try { localStorage.setItem(KEY, next); } catch { /* storage unavailable: the choice lasts for this visit */ }
    return next;
  }), []);
  return { sky, toggle };
}
