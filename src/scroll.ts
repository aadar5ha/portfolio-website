/** Visitors who ask their device for less motion get none. */
export const lessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Few processor cores, little memory, or a visitor who saves data: the smallest movements are left out. */
const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
export const weakDevice =
  (device.hardwareConcurrency ?? 8) <= 2 || (device.deviceMemory ?? 8) <= 2 || !!device.connection?.saveData;

/** The part of a popup that scrolls, seen from anything inside it. */
export const scrollBox = (inside: Element) => inside.closest('.content')!;

/** How far `target` is below the top edge of its scroll box. */
export const distance = (target: Element) =>
  target.getBoundingClientRect().top - scrollBox(target).getBoundingClientRect().top;
