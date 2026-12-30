import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { ISLANDS, TILT, type Layout } from '../map/geography';

export interface View { x: number; y: number; k: number; w: number; h: number }
export type Listener = (v: View) => void;
const MAX_ZOOM = 2.4, DRAG_THRESHOLD = 5;
/** How long the map takes to reach the next island: off at once, then a soft landing. */
export const FLIGHT_MS = 620;
const ease = (t: number) => 1 - (1 - t) ** 3;
export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The map is a real scroller: wheel, touch, scrollbar and keyboard all scroll natively.
 * This adds mouse dragging, zoom (buttons, pinch, Ctrl + wheel, + and - keys) and flights to a point.
 * At zoom 1 the chart fits the frame's width.
 */
export function useScrollMap(layout: Layout) {
  const frame = useRef<HTMLDivElement>(null), sizer = useRef<HTMLDivElement>(null), world = useRef<HTMLDivElement>(null);
  const zoom = useRef(1), raf = useRef(0), chart = useRef(layout), listeners = useRef(new Set<Listener>()), room = useRef(0);
  chart.current = layout;

  const api = useMemo(() => {
    const get = (): View => { const f = frame.current; return f ? { x: -f.scrollLeft, y: -f.scrollTop, k: (f.clientWidth / chart.current.w) * zoom.current, w: f.clientWidth, h: f.clientHeight } : { x: 0, y: 0, k: 1, w: 0, h: 0 }; };
    const emit = () => { const v = get(); listeners.current.forEach((l) => l(v)); };
    /** However long the welcome text is, the chart starts low enough to leave it clear of the first island (and of the sun, where that sits right above it). */
    const measure = () => {
      const text = world.current!.querySelector<HTMLElement>('.welcome'), l = chart.current, p = l.islands[0], f = frame.current!;
      const land = p.y - ISLANDS[0].radius[1] * TILT * 1.14 * p.s, clear = l.w < 1000 ? Math.min(land, l.lamp.y - 62) : land;
      room.current = text ? Math.max(0, 26 + (text.offsetHeight + 14) * l.w / f.clientWidth - clear) : 0;
    };
    const size = () => {
      const { k } = get(), { w, h } = chart.current, el = world.current!, box = sizer.current!;
      el.style.width = `${w}px`; el.style.height = `${h}px`; el.style.transform = `scale(${k}) translateY(${room.current}px)`;
      // Only the words and buttons need these. Set on the whole map, they would restyle every drawing at each step of a zoom.
      for (const e of el.querySelectorAll<HTMLElement>('.welcome, #checkpoints, .sky-toggle')) { e.style.setProperty('--room', `${room.current}px`); e.style.setProperty('--inv', String(1 / k)); }
      box.style.width = `${w * k}px`; box.style.height = `${(h + room.current) * k}px`;
      frame.current!.dataset.zoomed = zoom.current > 1.01 ? 'in' : 'fit';
      emit();
    };
    const stop = () => cancelAnimationFrame(raf.current);
    const tween = (ms: number, step: (e: number) => void) => {
      stop();
      if (!ms || prefersReducedMotion()) return step(1);
      const t0 = performance.now(), tick = (now: number) => { const t = Math.min(1, Math.max(0, (now - t0) / ms)); step(ease(t)); if (t < 1) raf.current = requestAnimationFrame(tick); };
      raf.current = requestAnimationFrame(tick);
    };
    const zoomAt = (px: number, py: number, z: number, ms = 0) => {
      const f = frame.current!, z0 = zoom.current, z1 = Math.min(MAX_ZOOM, Math.max(1, z)), ax = (f.scrollLeft + px) / z0, ay = (f.scrollTop + py) / z0;
      tween(ms, (e) => { zoom.current = z0 + (z1 - z0) * e; size(); f.scrollLeft = ax * zoom.current - px; f.scrollTop = ay * zoom.current - py; });
    };
    const scrollTo = (left: number, top: number, ms: number) => {
      const f = frame.current!, a = f.scrollLeft, b = f.scrollTop, l = Math.max(0, Math.min(f.scrollWidth - f.clientWidth, left)), t = Math.max(0, Math.min(f.scrollHeight - f.clientHeight, top));
      tween(ms, (e) => { f.scrollLeft = a + (l - a) * e; f.scrollTop = b + (t - b) * e; });
    };
    return {
      get, emit, measure, size, stop, zoomAt, zoom,
      zoomBy: (m: number) => { const { w, h } = get(); zoomAt(w / 2, h / 2, zoom.current * m, 240); },
      reset: () => { const f = frame.current!, z0 = zoom.current, l0 = f.scrollLeft, t0 = f.scrollTop; tween(700, (e) => { zoom.current = z0 + (1 - z0) * e; size(); f.scrollLeft = l0 * (1 - e); f.scrollTop = t0 * (1 - e); }); },
      /** Scroll a chart point to a position in the frame. `pin` slides the sheet itself when the scroll runs out (last island, phone). */
      flyTo: (p: readonly [number, number], ax: number, ay: number, pin = false, ms = FLIGHT_MS) => {
        const { k, w, h } = get(), f = frame.current!, top = (p[1] + room.current) * k - h * ay, max = f.scrollHeight - f.clientHeight;
        world.current!.style.translate = pin && top > max ? `0 ${max - top}px` : '';
        scrollTo(p[0] * k - w * ax, top, ms);
      },
      release: () => { world.current!.style.translate = ''; },
      subscribe: (l: Listener) => { listeners.current.add(l); l(get()); return () => { listeners.current.delete(l); }; },
    };
  }, []);

  // Keep the same part of the chart in view when the window or the layout changes.
  const span = useRef(0);
  useLayoutEffect(() => {
    const f = frame.current!;
    const fit = () => { const at = span.current ? f.scrollTop / span.current : 0; api.measure(); api.size(); span.current = sizer.current!.offsetHeight; f.scrollTop = at * span.current; };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(f); const text = world.current!.querySelector('.welcome'); if (text) watch.observe(text);
    return () => watch.disconnect();
  }, [api, layout]);

  useEffect(() => {
    const el = frame.current!;
    let start: { x: number; y: number; l: number; t: number } | null = null, dragging = false, pinch = 0;
    const down = (e: PointerEvent) => { api.stop(); dragging = false; if (e.pointerType === 'mouse' && e.button === 0) start = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop }; };
    const move = (e: PointerEvent) => {
      if (!start) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!dragging) { if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return; dragging = true; el.setPointerCapture(e.pointerId); el.dataset.dragging = ''; }
      el.scrollLeft = start.l - dx; el.scrollTop = start.t - dy;
    };
    const up = () => { start = null; delete el.dataset.dragging; };
    // A drag that ends on an island must not count as a click on it.
    const click = (e: MouseEvent) => { if (dragging) { e.stopPropagation(); e.preventDefault(); dragging = false; } };
    const wheel = (e: WheelEvent) => {
      api.stop();
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault(); const b = el.getBoundingClientRect();
      api.zoomAt(e.clientX - b.left, e.clientY - b.top, api.zoom.current * Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.004));
    };
    const spread = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const touch = (e: TouchEvent) => {
      if (e.touches.length !== 2) { pinch = 0; return; }
      e.preventDefault(); const d = spread(e.touches), b = el.getBoundingClientRect();
      if (pinch) api.zoomAt((e.touches[0].clientX + e.touches[1].clientX) / 2 - b.left, (e.touches[0].clientY + e.touches[1].clientY) / 2 - b.top, api.zoom.current * (d / pinch));
      pinch = d;
    };
    const end = () => { pinch = 0; };
    el.addEventListener('scroll', api.emit, { passive: true }); el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('click', click, true); el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('touchmove', touch, { passive: false }); el.addEventListener('touchend', end);
    return () => {
      el.removeEventListener('scroll', api.emit); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      el.removeEventListener('click', click, true); el.removeEventListener('wheel', wheel); el.removeEventListener('touchmove', touch); el.removeEventListener('touchend', end); api.stop();
    };
  }, [api]);

  const onKeyDown = useCallback((e: React.KeyboardEvent) => {
    const keys: Record<string, () => void> = { '+': () => api.zoomBy(1.35), '=': () => api.zoomBy(1.35), '-': () => api.zoomBy(1 / 1.35), '0': api.reset };
    if (keys[e.key] && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); keys[e.key](); }
  }, [api]);

  return { frame, sizer, world, api, onKeyDown };
}
export type MapApi = ReturnType<typeof useScrollMap>['api'];
