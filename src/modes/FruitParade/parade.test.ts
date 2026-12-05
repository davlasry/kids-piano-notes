import { describe, expect, it } from 'vitest';
import { BASE_PX_PER_S, ENTRY_X, FIRST_X, SPACING, ZONE, createParade, fruitInZone, isDone, step, tap } from './parade';

const toZone = (x: number) => ((x - (ZONE.from + ZONE.to) / 2) / BASE_PX_PER_S) * 1000;

describe('parade', () => {
  it('queues fruits right of the band, spaced like the board', () => {
    const s = createParade(['C4', 'D4', 'E4']);
    expect(s.fruits.map((f) => f.x)).toEqual([FIRST_X, FIRST_X + SPACING, FIRST_X + 2 * SPACING]);
    expect(fruitInZone(s)).toBeNull();
  });

  it('taps outside the band are free play', () => {
    const s = createParade(['C4']);
    expect(tap(s, 'D4').kind).toBe('free');
    expect(s.misses).toBe(0);
  });

  it('catches the matching key while the fruit is in the band', () => {
    const s = createParade(['C4', 'D4']);
    step(s, toZone(FIRST_X));
    expect(fruitInZone(s)?.pitch).toBe('C4');
    expect(tap(s, 'E4').kind).toBe('wrong');
    expect(tap(s, 'C4').kind).toBe('catch');
    expect(s).toMatchObject({ caught: 1, misses: 1, streak: 1 });
    expect(s.fruits.map((f) => f.pitch)).toEqual(['D4']);
  });

  it('a fruit that slips past rolls back to the end of the queue, never a loss', () => {
    const s = createParade(['C4', 'D4']);
    const missed = step(s, ((FIRST_X - ZONE.from + 1) / BASE_PX_PER_S) * 1000);
    expect(missed.map((f) => f.pitch)).toEqual(['C4']);
    expect(s.misses).toBe(1);
    const c4 = s.fruits.find((f) => f.pitch === 'C4')!;
    expect(c4.rolling?.to).toBeGreaterThanOrEqual(ENTRY_X);
    expect(fruitInZone(s)).toBeNull();
    for (let i = 0; i < 20; i++) step(s, 50);
    expect(c4.rolling).toBeNull();
    expect(c4.missed).toBe(true);
    expect(s.fruits).toHaveLength(2);
  });

  it('speeds up only after 5 catches in a row', () => {
    const s = createParade(['C4', 'C4', 'C4', 'C4', 'C4', 'C4', 'C4'], 1);
    const catchNext = () => {
      while (!fruitInZone(s)) step(s, 50);
      return tap(s, 'C4');
    };
    for (let i = 0; i < 4; i++) expect(catchNext()).toMatchObject({ kind: 'catch', speedUp: false });
    expect(s.speed).toBe(1);
    expect(catchNext()).toMatchObject({ kind: 'catch', speedUp: true });
    expect(s.speed).toBeGreaterThan(1);
  });

  it('a wrong tap resets the streak', () => {
    const s = createParade(['C4', 'C4', 'C4', 'C4', 'C4', 'C4'], 1);
    for (let i = 0; i < 4; i++) {
      while (!fruitInZone(s)) step(s, 50);
      tap(s, 'C4');
    }
    while (!fruitInZone(s)) step(s, 50);
    tap(s, 'D4');
    expect(tap(s, 'C4')).toMatchObject({ kind: 'catch', speedUp: false });
    expect(s.speed).toBe(1);
  });

  it('is done once every fruit is caught', () => {
    const s = createParade(['E4']);
    while (!fruitInZone(s)) step(s, 50);
    tap(s, 'E4');
    expect(isDone(s)).toBe(true);
  });
});
