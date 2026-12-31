/** Visitors who ask their device for less motion get none. */
export const lessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The part of a popup that scrolls, seen from anything inside it. */
export const scrollBox = (inside: Element) => inside.closest('.content')!;

/** How far `target` is below the top edge of its scroll box. */
export const distance = (target: Element) =>
  target.getBoundingClientRect().top - scrollBox(target).getBoundingClientRect().top;
