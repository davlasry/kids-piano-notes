import type { AnimalId } from '../characters/types';
import type { Progress } from '../state/types';
import { LEVELS, levelKey } from './levels';
import type { ModeId } from './types';

export interface Stop {
  mode: ModeId;
  level: number;
}

/** PLAN unlock order: each mode's first stop appears in this order on the path. */
export const MODE_ORDER: readonly ModeId[] = ['findKey', 'echo', 'clefs', 'readStaff', 'frogBridge', 'fruitParade', 'chordPicnic'];

export interface ModeInfo {
  title: string;
  /** Short skill label (map signpost / home card). */
  skill: string;
  animal: AnimalId;
  animalName: string;
}

// JEcho draws Kiki singing, so the game is Kiki's; the map still shows Ella's "Listen" signpost for it (JMap).
export const MODE_INFO: Record<ModeId, ModeInfo> = {
  findKey: { title: 'Feed Leo', skill: 'Find the key', animal: 'lion', animalName: 'Leo' },
  echo: { title: 'Parrot echo', skill: 'Listen', animal: 'parrot', animalName: 'Kiki' },
  clefs: { title: 'Meet the clefs', skill: 'Clefs', animal: 'parrot', animalName: 'Kiki' },
  readStaff: { title: 'Feed Kiki', skill: 'Read the staff', animal: 'parrot', animalName: 'Kiki' },
  frogBridge: { title: 'Frog bridge', skill: 'Read a melody', animal: 'frog', animalName: 'Frog' },
  fruitParade: { title: 'Fruit parade', skill: 'Reading speed', animal: 'monkey', animalName: 'Momo' },
  chordPicnic: { title: 'Chord picnic', skill: 'Chords', animal: 'monkey', animalName: 'Momo' },
};

export interface Signpost {
  animal: AnimalId;
  name: string;
  /** Text on the JMap signpost. */
  label: string;
  fill: string;
  mode: ModeId;
}

/** The 4 animal signposts on the JMap board, in board order. */
export const SIGNPOSTS: readonly Signpost[] = [
  { animal: 'lion', name: 'Leo', label: 'Find the key', fill: '#FFB547', mode: 'findKey' },
  { animal: 'parrot', name: 'Kiki', label: 'Read the staff', fill: '#FF6B6B', mode: 'readStaff' },
  { animal: 'elephant', name: 'Ella', label: 'Listen', fill: '#B7C4D9', mode: 'echo' },
  { animal: 'monkey', name: 'Momo', label: 'Chords', fill: '#C79A6B', mode: 'chordPicnic' },
];

const s = (mode: ModeId, level: number): Stop => ({ mode, level });

/** Linear path. Modes interleave for variety; within a mode levels stay in order. */
export const JOURNEY: readonly Stop[] = [
  s('findKey', 0),
  s('findKey', 1),
  s('echo', 0),
  s('findKey', 2),
  s('echo', 1),
  s('clefs', 0),
  s('readStaff', 0),
  s('findKey', 3),
  s('readStaff', 1),
  s('echo', 2),
  s('frogBridge', 0),
  s('readStaff', 2),
  s('fruitParade', 0),
  s('findKey', 4),
  s('frogBridge', 1),
  s('readStaff', 3),
  s('echo', 3),
  s('fruitParade', 1),
  s('chordPicnic', 0),
  s('readStaff', 4),
  s('frogBridge', 2),
  s('chordPicnic', 1),
  s('fruitParade', 2),
  s('readStaff', 5),
  s('chordPicnic', 2),
  s('chordPicnic', 3),
];

function starsAt(progress: Progress, i: number): number {
  const stop = JOURNEY[i];
  return stop ? (progress.levels[levelKey(stop.mode, stop.level)]?.stars ?? 0) : 0;
}

/** -1 when the level is not on the path. */
export function stopIndex(mode: ModeId, level: number): number {
  return JOURNEY.findIndex((x) => x.mode === mode && x.level === level);
}

/** First stop without a star ("play now"); null once the whole path is done. */
export function currentStop(progress: Progress): number | null {
  const i = JOURNEY.findIndex((_, k) => starsAt(progress, k) === 0);
  return i === -1 ? null : i;
}

export function isStopUnlocked(progress: Progress, i: number): boolean {
  if (i < 0 || i >= JOURNEY.length) return false;
  return i === 0 || starsAt(progress, i - 1) >= 1;
}

export function isLevelUnlocked(progress: Progress, mode: ModeId, level: number): boolean {
  return isStopUnlocked(progress, stopIndex(mode, level));
}

export function firstStopOf(mode: ModeId): number {
  return JOURNEY.findIndex((x) => x.mode === mode);
}

export function isModeUnlocked(progress: Progress, mode: ModeId): boolean {
  return isStopUnlocked(progress, firstStopOf(mode));
}

/** Every finished session earns ≥1 star, so stars needed = unstarred stops before the mode's first stop. */
export function starsToUnlock(progress: Progress, mode: ModeId): number {
  const first = firstStopOf(mode);
  let n = 0;
  for (let i = 0; i < first; i++) if (starsAt(progress, i) === 0) n++;
  return n;
}

/** For "3 more stars to open the Chord picnic": the next locked mode in unlock order. */
export function nextLockedMode(progress: Progress): { mode: ModeId; starsNeeded: number } | null {
  const mode = MODE_ORDER.find((m) => !isModeUnlocked(progress, m));
  return mode ? { mode, starsNeeded: starsToUnlock(progress, mode) } : null;
}

/** Next locked map signpost animal, in path order. */
export function nextLockedSignpost(progress: Progress): { signpost: Signpost; starsNeeded: number } | null {
  const locked = SIGNPOSTS.filter((sp) => !isModeUnlocked(progress, sp.mode)).sort(
    (a, b) => firstStopOf(a.mode) - firstStopOf(b.mode),
  );
  const sp = locked[0];
  return sp ? { signpost: sp, starsNeeded: starsToUnlock(progress, sp.mode) } : null;
}

/** Unlocked modes (besides the starter) whose unlock party has not played yet. */
export function pendingUnlockCelebrations(progress: Progress): ModeId[] {
  return MODE_ORDER.filter(
    (m) => m !== JOURNEY[0]!.mode && isModeUnlocked(progress, m) && !progress.celebratedUnlocks.includes(m),
  );
}

export function nextStopAfter(mode: ModeId, level: number): Stop | null {
  const i = stopIndex(mode, level);
  return i === -1 ? null : (JOURNEY[i + 1] ?? null);
}

export function levelCount(mode: ModeId): number {
  return LEVELS[mode].length;
}
