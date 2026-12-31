import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';

const MAX_ZOOM = 2.6;
const DRAG_THRESHOLD = 5;
interface Chart {
  w: number;
  h: number;
  islands: { label: [x: number, y: number] }[];
}

/**
 * The map is a real scroller: wheel, touch, scrollbar and keyboard all scroll natively.
 * This adds mouse dragging and zoom (buttons, pinch, Ctrl + wheel, + and - keys). At zoom 1 the chart fits the frame's width.
 */
export function useScrollMap(layout: Chart) {
  const frame = useRef<HTMLDivElement>(null);
  const sizer = useRef<HTMLDivElement>(null);
  const zoom = useRef(1);
  const chart = useRef(layout);
  const room = useRef(0);
  const drop = useRef(0);
  chart.current = layout;

  const api = useMemo(() => {
    const scale = () => (frame.current!.clientWidth / chart.current.w) * zoom.current;
    /** On wide screens the welcome text stands beside the first island. The first label slides down to stay clear of it, and when that is not enough the whole map does (in chart units). */
    const measure = () => {
      const f = frame.current!;
      const { w, islands } = chart.current;
      const text = f.querySelector<HTMLElement>('.welcome');
      const k = f.clientWidth / w;
      const need =
        text && getComputedStyle(text).position === 'absolute'
          ? Math.max(0, (text.offsetTop + text.offsetHeight + 48) / k + 24 - islands[0].label[1])
          : 0;
      drop.current = Math.min(need, 225);
      room.current = need - drop.current;
    };
    const size = () => {
      const k = scale();
      const box = sizer.current!;
      const h = chart.current.h + room.current;
      box.style.setProperty('--k', String(k));
      box.style.setProperty('--room', `${room.current}px`);
      box.style.setProperty('--drop', `${drop.current}px`);
      box.style.width = `${chart.current.w * k}px`;
      box.style.height = `${h * k}px`;
      frame.current!.dataset.zoomed = zoom.current > 1.01 ? 'in' : 'fit';
    };
    /** Zoom and keep the point under the pointer where it is. */
    const zoomAt = (px: number, py: number, to: number) => {
      const f = frame.current!;
      const z = zoom.current;
      const next = Math.min(MAX_ZOOM, Math.max(1, to));
      const top = sizer.current!.offsetTop;
      const ax = (f.scrollLeft + px) / z;
      const ay = (f.scrollTop + py - top) / z;
      zoom.current = next;
      size();
      f.scrollLeft = ax * next - px;
      f.scrollTop = ay * next + top - py;
    };
    return {
      size,
      measure,
      zoomAt,
      zoom,
      zoomBy: (m: number) => {
        const f = frame.current!;
        zoomAt(f.clientWidth / 2, f.clientHeight / 2, zoom.current * m);
      },
      reset: () => {
        zoom.current = 1;
        size();
        frame.current!.scrollTo({ left: 0, top: 0 });
      },
      /** Put a point of the chart in the middle of the frame. */
      show: (x: number, y: number) => {
        const f = frame.current!;
        const k = scale();
        f.scrollTo({
          left: x * k - f.clientWidth / 2,
          top: (y + room.current) * k + sizer.current!.offsetTop - f.clientHeight / 2,
        });
      },
    };
  }, []);

  // Keep the same part of the chart in view when the window or the layout changes.
  const span = useRef(0);
  useLayoutEffect(() => {
    const f = frame.current!;
    const fit = () => {
      const at = span.current ? f.scrollTop / span.current : 0;
      api.measure();
      api.size();
      span.current = sizer.current!.offsetHeight;
      f.scrollTop = at * span.current;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(f);
    const text = f.querySelector('.welcome');
    if (text) watch.observe(text);
    return () => watch.disconnect();
  }, [api, layout]);

  useEffect(() => {
    const el = frame.current!;
    const off = new AbortController();
    const on = { signal: off.signal };
    let start: { x: number; y: number; l: number; t: number } | null = null;
    let dragging = false;
    let pinch = 0;
    const up = () => {
      start = null;
      delete el.dataset.dragging;
    };
    const spread = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    el.addEventListener(
      'pointerdown',
      (e) => {
        dragging = false;
        if (e.pointerType === 'mouse' && e.button === 0)
          start = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop };
      },
      on,
    );
    el.addEventListener(
      'pointermove',
      (e) => {
        if (!start) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (!dragging) {
          if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
          dragging = true;
          el.setPointerCapture(e.pointerId);
          el.dataset.dragging = '';
        }
        el.scrollLeft = start.l - dx;
        el.scrollTop = start.t - dy;
      },
      on,
    );
    el.addEventListener('pointerup', up, on);
    el.addEventListener('pointercancel', up, on);
    // A drag that ends on an island must not count as a click on it.
    el.addEventListener(
      'click',
      (e) => {
        if (dragging) {
          e.stopPropagation();
          e.preventDefault();
          dragging = false;
        }
      },
      { ...on, capture: true },
    );
    el.addEventListener(
      'wheel',
      (e) => {
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        const b = el.getBoundingClientRect();
        api.zoomAt(
          e.clientX - b.left,
          e.clientY - b.top,
          api.zoom.current * Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.004),
        );
      },
      { ...on, passive: false },
    );
    el.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length !== 2) {
          pinch = 0;
          return;
        }
        e.preventDefault();
        const d = spread(e.touches);
        const b = el.getBoundingClientRect();
        const [p, q] = [e.touches[0], e.touches[1]];
        if (pinch)
          api.zoomAt(
            (p.clientX + q.clientX) / 2 - b.left,
            (p.clientY + q.clientY) / 2 - b.top,
            api.zoom.current * (d / pinch),
          );
        pinch = d;
      },
      { ...on, passive: false },
    );
    el.addEventListener(
      'touchend',
      () => {
        pinch = 0;
      },
      on,
    );
    return () => off.abort();
  }, [api]);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const keys: Record<string, () => void> = {
        '+': () => api.zoomBy(1.35),
        '=': () => api.zoomBy(1.35),
        '-': () => api.zoomBy(1 / 1.35),
        '0': api.reset,
      };
      if (keys[e.key] && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        keys[e.key]();
      }
    },
    [api],
  );
  return { frame, sizer, api, onKeyDown };
}
