import { JOURNEY } from '../core/journey';

/** JMap stop centers (board px, 390×844), path order bottom → top. */
export const MAP_POINTS: readonly (readonly [number, number])[] = [
  [72, 706], [190, 702], [262, 640], [150, 578], [76, 500], [190, 456], [262, 384], [150, 324], [86, 262], [228, 170],
];
export const STOPS_PER_PAGE = MAP_POINTS.length;

/** Journey indices drawn on the map: the page of 10 that holds `current` (null = path finished → last page). */
export function mapWindow(current: number | null, total = JOURNEY.length): number[] {
  const focus = current ?? total - 1;
  const start = Math.floor(focus / STOPS_PER_PAGE) * STOPS_PER_PAGE;
  const end = Math.min(start + STOPS_PER_PAGE, total);
  return Array.from({ length: end - start }, (_, k) => start + k);
}

export type StopKind = 'done' | 'current' | 'locked';

export function stopKind(i: number, current: number | null): StopKind {
  if (current === null || i < current) return 'done';
  return i === current ? 'current' : 'locked';
}

/** Board band the path/stops/signposts live in (between the top bar and the Play CTA). */
const BAND_TOP = 100;
const BAND_H = 641;

export interface MapFit {
  /** Scale applied to the 390×844 board layer. */
  s: number;
  x: number;
  y: number;
  /** Chrome offsets (top bar top, CTA bottom), in screen px. */
  barTop: number;
  ctaBottom: number;
}

/**
 * Fit the board layer into a W×H screen: chrome (top bar, CTA) keeps its size, the path band scales to the space
 * between them. At 390×844 this is the identity, so the board's coordinates land exactly.
 */
export function mapFit(w: number, h: number): MapFit {
  const barTop = Math.round(Math.min(52, Math.max(16, h * (52 / 844))));
  const ctaBottom = Math.round(Math.min(28, Math.max(14, h * (28 / 844))));
  const regionTop = barTop + 48;
  const regionBottom = h - ctaBottom - 75;
  const s = Math.max(0.5, Math.min(w / 390, (regionBottom - regionTop) / BAND_H));
  const x = (w - 390 * s) / 2;
  const y = regionTop + (regionBottom - regionTop - BAND_H * s) / 2 - BAND_TOP * s;
  return { s, x, y, barTop, ctaBottom };
}
