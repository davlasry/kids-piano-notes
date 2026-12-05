/** Stars for a finished session from total misses. Never 0: finishing always earns a star. */
export function starsForMisses(misses: number): 1 | 2 | 3 {
  if (misses <= 1) return 3;
  if (misses <= 4) return 2;
  return 1;
}

export type DotState = 'done' | 'current' | 'todo';

/** Progress dots for a session: `done` rounds finished out of `total`. */
export function progressDots(total: number, done: number): DotState[] {
  return Array.from({ length: total }, (_, i) => (i < done ? 'done' : i === done ? 'current' : 'todo'));
}

/** Glow hint after this many misses on the same round (PLAN/DELIGHT). */
export const HINT_AFTER_MISSES = 2;

export function shouldHint(missesThisRound: number): boolean {
  return missesThisRound >= HINT_AFTER_MISSES;
}
