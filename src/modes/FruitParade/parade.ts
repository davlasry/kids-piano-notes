import type { Pitch } from '../../core/notes';

/** JRain staff-card coordinates (358×250). Fruits ride notes right → left toward the catch band. */
export const ZONE = { from: 60, to: 114 } as const;
export const SPACING = 90;
export const FIRST_X = 230;
/** Rolled-back fruits rejoin the queue no nearer than just off the card's right edge. */
export const ENTRY_X = 380;
/** px/s at speed 1: a fruit stays catchable for ~1.8 s. */
export const BASE_PX_PER_S = 30;
export const ROLL_MS = 700;
export const STREAK_FOR_SPEEDUP = 5;
export const SPEEDUP = 1.2;
export const MAX_SPEED = 2;

export type FruitKind = 'apple' | 'lemon' | 'grapes';
const KINDS: FruitKind[] = ['apple', 'lemon', 'grapes'];

export interface Fruit {
  id: number;
  pitch: Pitch;
  kind: FruitKind;
  x: number;
  rolling: null | { from: number; to: number; t: number };
  /** Rolled back at least once (missed): its key may glow as a hint. */
  missed: boolean;
}

export interface Parade {
  fruits: Fruit[];
  speed: number;
  streak: number;
  caught: number;
  misses: number;
  total: number;
}

export type TapResult = { kind: 'catch'; fruit: Fruit; speedUp: boolean } | { kind: 'wrong'; fruit: Fruit } | { kind: 'free' };

export function createParade(pitches: Pitch[], speed = 1): Parade {
  return {
    fruits: pitches.map((pitch, i) => ({
      id: i,
      pitch,
      kind: KINDS[i % KINDS.length]!,
      x: FIRST_X + i * SPACING,
      rolling: null,
      missed: false,
    })),
    speed,
    streak: 0,
    caught: 0,
    misses: 0,
    total: pitches.length,
  };
}

export const isDone = (s: Parade) => s.fruits.length === 0;

/** Front-most marching fruit, if it is inside the catch band. */
export function fruitInZone(s: Parade): Fruit | null {
  let front: Fruit | null = null;
  for (const f of s.fruits) if (!f.rolling && (!front || f.x < front.x)) front = f;
  return front && front.x >= ZONE.from && front.x <= ZONE.to ? front : null;
}

const easeOut = (t: number) => 1 - (1 - t) * (1 - t);

/** Advances the parade by `dtMs` (mutates). Returns fruits that slipped past the band and started rolling back. */
export function step(s: Parade, dtMs: number): Fruit[] {
  const missed: Fruit[] = [];
  const dx = (BASE_PX_PER_S * s.speed * dtMs) / 1000;
  for (const f of s.fruits) {
    if (f.rolling) {
      f.rolling.t = Math.min(1, f.rolling.t + dtMs / ROLL_MS);
      f.x = f.rolling.from + (f.rolling.to - f.rolling.from) * easeOut(f.rolling.t);
      if (f.rolling.t >= 1) f.rolling = null;
      continue;
    }
    f.x -= dx;
    if (f.x < ZONE.from) missed.push(f);
  }
  for (const f of missed) {
    const tail = Math.max(...s.fruits.filter((o) => o !== f).map((o) => (o.rolling ? o.rolling.to : o.x)), -Infinity);
    f.rolling = { from: f.x, to: Math.max(ENTRY_X, tail + SPACING), t: 0 };
    f.missed = true;
    s.misses += 1;
    s.streak = 0;
  }
  return missed;
}

/** A key tap (mutates). Only judged while a fruit is in the band; other taps are free play. */
export function tap(s: Parade, p: Pitch): TapResult {
  const f = fruitInZone(s);
  if (!f) return { kind: 'free' };
  if (f.pitch !== p) {
    s.misses += 1;
    s.streak = 0;
    return { kind: 'wrong', fruit: f };
  }
  s.fruits = s.fruits.filter((o) => o !== f);
  s.caught += 1;
  s.streak += 1;
  const speedUp = s.streak % STREAK_FOR_SPEEDUP === 0 && s.speed < MAX_SPEED;
  if (speedUp) s.speed = Math.min(MAX_SPEED, s.speed * SPEEDUP);
  return { kind: 'catch', fruit: f, speedUp };
}
