import { parsePitch, type Pitch } from '../core/notes';

/** White notes followed by a black key (C#, D#, F#, G#, A#). */
const HAS_SHARP_AFTER = new Set(['C', 'D', 'F', 'G', 'A']);

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Left offsets (% of the key row) of decorative black keys, each 7% wide.
 * Boards: 7 keys → k·14.3 − 4 (10.3/24.6/53.2/67.5/81.8); 9 keys → k·100/9 − 3.5 (7.6/18.7/40.9/…).
 */
export function blackKeyLefts(keys: readonly Pitch[]): number[] {
  const n = keys.length;
  // The 7-key boards place the black key 0.5% left of the white-key seam; the 9-key board centres it.
  const step = n === 7 ? 14.3 : 100 / n;
  const back = n === 7 ? 4 : 3.5;
  const out: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    if (HAS_SHARP_AFTER.has(parsePitch(keys[i]!).id)) out.push(round1((i + 1) * step - back));
  }
  return out;
}

export interface KeyboardStyle {
  gap: number;
  radius: number;
  labelSize: number;
  subSize: number;
  dotSize: number;
  labelGap: number;
  bottomPad: number;
  transition: string;
  blackHeight: number;
}

/** Visual constants per board: ≤7 keys follow JStaff/JBridge, wider follow JPicnic, hidden follows JRain. */
export function keyboardStyle(keyCount: number, height: number, hiddenLabels: boolean): KeyboardStyle {
  const wide = keyCount > 7;
  return {
    gap: wide ? 3 : 4,
    radius: wide ? 12 : 14,
    labelSize: wide ? 13 : 15,
    subSize: 13,
    dotSize: hiddenLabels ? 12 : wide ? 9 : 10,
    labelGap: wide ? 3 : 2,
    bottomPad: hiddenLabels ? 12 : 10,
    transition: wide ? 'background .25s ease' : 'background .3s ease',
    blackHeight: blackKeyHeight(height, wide),
  };
}

/** Black-key heights the boards hand-picked per keybed height; linear fit in between. */
const BOARD_BLACK_HEIGHT: Record<number, number> = { 190: 100, 200: 106, 220: 116, 230: 122 };

export function blackKeyHeight(height: number, wide: boolean): number {
  if (wide && height === 200) return 104;
  return BOARD_BLACK_HEIGHT[height] ?? Math.round(0.55 * height - 4.5) - (wide ? 2 : 0);
}
