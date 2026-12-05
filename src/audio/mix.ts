/** Bus levels relative to voice (DELIGHT.md, Sound design). */
export const MIX_DB = { voice: 0, piano: -3, sfx: -9, music: -18 } as const;

export const DUCK = { depthDb: -8, attack: 0.08, release: 0.4 } as const;

export function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

export function gainToDb(gain: number): number {
  return gain <= 0 ? -Infinity : 20 * Math.log10(gain);
}

export interface AutomationPoint {
  /** Context time, seconds. */
  t: number;
  /** Linear gain. */
  v: number;
  /** 'set' = setValueAtTime, 'ramp' = linearRampToValueAtTime. */
  kind: 'set' | 'ramp';
}

/**
 * Ducking automation for a duck request at `now` that must hold until `holdUntil`.
 * `current` is the duck gain right now; `prevHoldUntil` is the end of an earlier duck still in effect,
 * so overlapping requests extend rather than restart the duck.
 */
export function duckPlan(
  now: number,
  holdUntil: number,
  current: number,
  prevHoldUntil = 0,
  opts: { depthDb: number; attack: number; release: number } = DUCK,
): { points: AutomationPoint[]; holdUntil: number } {
  const floor = dbToGain(opts.depthDb);
  const end = Math.max(holdUntil, prevHoldUntil, now);
  const points: AutomationPoint[] = [{ t: now, v: current, kind: 'set' }];
  // Attack time scales with how far we still have to fall, so an already-ducked bus doesn't dip twice.
  const remaining = current <= floor ? 0 : (current - floor) / (1 - floor);
  const attackEnd = now + opts.attack * Math.min(1, remaining);
  points.push({ t: attackEnd, v: floor, kind: 'ramp' });
  const holdEnd = Math.max(end, attackEnd);
  if (holdEnd > attackEnd) points.push({ t: holdEnd, v: floor, kind: 'set' });
  points.push({ t: holdEnd + opts.release, v: 1, kind: 'ramp' });
  return { points, holdUntil: holdEnd };
}

/** Gain of a duck plan at time t (linear interpolation). Used for tests and to read back state. */
export function gainAt(points: AutomationPoint[], t: number): number {
  let v = points[0]?.v ?? 1;
  for (let i = 0; i < points.length; i++) {
    const p = points[i]!;
    if (t < p.t) {
      if (p.kind === 'ramp' && i > 0) {
        const prev = points[i - 1]!;
        const k = (t - prev.t) / (p.t - prev.t || 1);
        return prev.v + (p.v - prev.v) * k;
      }
      return v;
    }
    v = p.v;
  }
  return v;
}
