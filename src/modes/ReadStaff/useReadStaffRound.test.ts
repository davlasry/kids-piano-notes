import { describe, expect, it } from 'vitest';
import { getLevel, levelKey } from '../../core/levels';
import { JOURNEY, stopIndex } from '../../core/journey';
import type { Progress } from '../../state/types';
import { bassUnlocked, levelForClef } from './useReadStaffRound';

/** Progress with a star on every path stop before `mode:level`. */
function upTo(mode: 'readStaff', level: number): Progress {
  const end = stopIndex(mode, level);
  const levels = Object.fromEntries(JOURNEY.slice(0, end).map((s) => [levelKey(s.mode, s.level), { stars: 1, plays: 1 }]));
  return { levels, stickers: [], celebratedUnlocks: [] };
}

describe('clef toggle', () => {
  it('appears only once the first bass level is open', () => {
    expect(bassUnlocked(upTo('readStaff', 2))).toBe(false);
    expect(bassUnlocked(upTo('readStaff', 3))).toBe(true);
  });

  it('jumps to the same step in the other clef when open, else the highest open one', () => {
    const p = upTo('readStaff', 4);
    expect(levelForClef(p, getLevel('readStaff', 0), 'bass')).toBe(3);
    expect(levelForClef(p, getLevel('readStaff', 1), 'bass')).toBe(4);
    expect(levelForClef(p, getLevel('readStaff', 2), 'bass')).toBe(4);
    expect(levelForClef(p, getLevel('readStaff', 4), 'treble')).toBe(1);
    expect(levelForClef(p, getLevel('readStaff', 4), 'bass')).toBe(4);
  });

  it('returns null when the other clef has nothing open', () => {
    expect(levelForClef(upTo('readStaff', 1), getLevel('readStaff', 0), 'bass')).toBeNull();
  });

  it('bass levels use the bass clef', () => {
    expect(getLevel('readStaff', 3).clef).toBe('bass');
  });
});
