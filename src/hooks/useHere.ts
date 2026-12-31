import { useEffect, useState } from 'react';

/** The island in the middle of the screen, or its name, as its place in the row. */
export function useHere() {
  const [here, setHere] = useState(0);
  useEffect(() => {
    const stops = [...document.querySelectorAll('.stop')];
    const watch = new IntersectionObserver(
      (seen) => {
        const e = seen.filter((s) => s.isIntersecting).at(-1);
        if (e) setHere(stops.indexOf(e.target.closest('.stop')!));
      },
      { root: document.querySelector('.viewport'), rootMargin: '-46% 0px -46% 0px' },
    );
    document.querySelectorAll('.land, .label').forEach((e) => watch.observe(e));
    return () => watch.disconnect();
  }, []);
  return here;
}
