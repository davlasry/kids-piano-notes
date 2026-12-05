import { describe, expect, it } from 'vitest';
import { BOARD_STONES, FROG_START, frogPosition, stonePositions } from './bridge';
import { SONGS } from '../../core/songs';

describe('stonePositions', () => {
  it('uses the board stones for a 5-note song', () => {
    expect(stonePositions(5)).toEqual(BOARD_STONES);
  });

  it.each(SONGS.map((s) => s.pitches.length))('spans the board river for %i stones without overlap', (n) => {
    const stones = stonePositions(n);
    expect(stones).toHaveLength(n);
    expect(stones[0]![0]).toBe(10);
    expect(stones[n - 1]![0]).toBe(292);
    for (let i = 1; i < n; i++) expect(stones[i]![0] - stones[i - 1]![0]).toBeGreaterThanOrEqual(56);
  });
});

describe('frogPosition', () => {
  it('starts on the bank, then sits on the last stone reached', () => {
    const stones = stonePositions(5);
    expect(frogPosition(0, stones)).toEqual([...FROG_START]);
    expect(frogPosition(2, stones)).toEqual([86, 68]);
    expect(frogPosition(9, stones)).toEqual([298, 86]);
  });
});
