import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

/**
 * Renders board-sized content (w×h px, absolute coordinates) scaled down to the available width,
 * and optionally to `maxScale`, so narrow/short phones keep the board's exact geometry.
 */
export function FitBox({
  w,
  h,
  maxScale = 1,
  children,
  style,
}: {
  w: number;
  h: number;
  maxScale?: number;
  children: ReactNode;
  style?: CSSProperties;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(w);

  useLayoutEffect(() => {
    const el = outer.current;
    if (!el) return;
    const measure = () => setAvail(el.clientWidth || w);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);

  const k = Math.min(1, maxScale, avail / w);
  return (
    <div
      ref={outer}
      style={{
        position: 'relative',
        width: '100%',
        height: h * k,
        flexShrink: 0,
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: (avail - w * k) / 2,
          width: w,
          height: h,
          transform: k === 1 ? undefined : `scale(${k})`,
          transformOrigin: '0 0',
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** True on short phones (≤ 720 px tall): screens trim the notch padding so the keybed still fits. */
export function useShortScreen(limit = 720): boolean {
  const [short, setShort] = useState(() => typeof window !== 'undefined' && window.innerHeight <= limit);
  useLayoutEffect(() => {
    const on = () => setShort(window.innerHeight <= limit);
    on();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, [limit]);
  return short;
}

/** Client-px point of an svg-space coordinate inside `svg` (which may be CSS-scaled). */
export function svgPointToClient(svg: SVGSVGElement | null, x: number, y: number, vbWidth: number) {
  if (!svg) return undefined;
  const r = svg.getBoundingClientRect();
  const k = r.width / vbWidth;
  return { x: r.left + x * k, y: r.top + y * k };
}

export function centerOf(el: Element | null | undefined) {
  if (!el) return undefined;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
