import { useSyncExternalStore } from 'react';

let here = 0;
let watch: IntersectionObserver;
const listeners = new Set<() => void>();

const look = () => {
  const stops = [...document.querySelectorAll('.stop')];
  watch = new IntersectionObserver(
    (seen) => {
      const e = seen.filter((s) => s.isIntersecting).at(-1);
      if (!e) return;
      here = stops.indexOf(e.target.closest('.stop')!);
      listeners.forEach((tell) => tell());
    },
    { root: document.querySelector('.viewport'), rootMargin: '-46% 0px -46% 0px' },
  );
  document.querySelectorAll('.land, .label').forEach((e) => watch.observe(e));
};
const subscribe = (tell: () => void) => {
  if (!listeners.size) look();
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
    if (!listeners.size) watch.disconnect();
  };
};

/** The island in the middle of the screen, or its name, as its place in the row. One observer serves the header and the map controls. */
export const useHere = () => useSyncExternalStore(subscribe, () => here);
