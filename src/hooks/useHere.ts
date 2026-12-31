import { useEffect, useState } from 'react';

/** The island in the middle of the screen, as its place in the row. */
export function useHere() {
  const [here, setHere] = useState(0);
  useEffect(() => {
    const lands = [...document.querySelectorAll('.land')], watch = new IntersectionObserver((seen) => { const e = seen.filter((s) => s.isIntersecting).at(-1); if (e) setHere(lands.indexOf(e.target)); }, { root: document.querySelector('.viewport'), rootMargin: '-46% 0px -46% 0px' });
    lands.forEach((l) => watch.observe(l));
    return () => watch.disconnect();
  }, []);
  return here;
}
