import type { Progress } from '../state/types';
import {
  currentStop, isLevelUnlocked, isModeUnlocked, isStopUnlocked, JOURNEY, MODE_ORDER, nextLockedMode,
  nextLockedSignpost, nextStopAfter, pendingUnlockCelebrations, starsToUnlock, stopIndex,
} from './journey';
import { LEVELS, levelKey } from './levels';
import type { ModeId } from './types';

const empty = (): Progress => ({ levels: {}, stickers: [], celebratedUnlocks: [] });
const withStops = (n: number, stars = 1): Progress => {
  const p = empty();
  JOURNEY.slice(0, n).forEach((s) => (p.levels[levelKey(s.mode, s.level)] = { stars, plays: 1 }));
  return p;
};

test('path covers every level exactly once, modes first appear in unlock order', () => {
  expect(JOURNEY.length).toBeGreaterThanOrEqual(10);
  const keys = JOURNEY.map((s) => levelKey(s.mode, s.level));
  expect(new Set(keys).size).toBe(keys.length);
  const all = (Object.keys(LEVELS) as ModeId[]).flatMap((m) => LEVELS[m].map((l) => l.id));
  expect([...keys].sort()).toEqual([...all].sort());
  const firstSeen = [...new Set(JOURNEY.map((s) => s.mode))];
  expect(firstSeen).toEqual(MODE_ORDER);
  for (const m of MODE_ORDER) {
    const levels = JOURNEY.filter((s) => s.mode === m).map((s) => s.level);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
  }
});

test('unlocking is linear', () => {
  const p = withStops(2);
  expect(currentStop(p)).toBe(2);
  expect(isStopUnlocked(p, 0)).toBe(true);
  expect(isStopUnlocked(p, 2)).toBe(true);
  expect(isStopUnlocked(p, 3)).toBe(false);
  expect(isStopUnlocked(p, -1)).toBe(false);
  expect(isModeUnlocked(p, 'echo')).toBe(true);
  expect(isModeUnlocked(p, 'clefs')).toBe(false);
  expect(isLevelUnlocked(p, 'findKey', 1)).toBe(true);
  expect(stopIndex('echo', 0)).toBe(2);
  expect(stopIndex('echo', 99)).toBe(-1);
  expect(currentStop(withStops(JOURNEY.length))).toBeNull();
  expect(nextStopAfter('findKey', 0)).toEqual({ mode: 'findKey', level: 1 });
});

test('stars needed to open the next mode / animal', () => {
  const p = empty();
  expect(nextLockedMode(p)).toEqual({ mode: 'echo', starsNeeded: 2 });
  const chordAt = stopIndex('chordPicnic', 0);
  const near = withStops(chordAt - 3);
  expect(starsToUnlock(near, 'chordPicnic')).toBe(3);
  expect(nextLockedMode(near)).toEqual({ mode: 'chordPicnic', starsNeeded: 3 });
  expect(nextLockedSignpost(near)?.signpost.name).toBe('Momo');
  expect(nextLockedSignpost(p)?.signpost.name).toBe('Ella');
  expect(nextLockedMode(withStops(JOURNEY.length))).toBeNull();
});

test('pending unlock celebrations', () => {
  const p = withStops(5);
  expect(pendingUnlockCelebrations(p)).toEqual(['echo', 'clefs']);
  p.celebratedUnlocks = ['echo'];
  expect(pendingUnlockCelebrations(p)).toEqual(['clefs']);
});
