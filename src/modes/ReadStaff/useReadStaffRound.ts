import { LEVELS, type LevelDef } from '../../core/levels';
import { isLevelUnlocked } from '../../core/journey';
import type { Clef } from '../../core/types';
import type { Progress } from '../../state/types';
import { useNoteSession, type NoteSession } from '../FindKey/useNoteSession';

/** JStaff board: next note 1150 ms after a correct tap; "Kiki is full!" party 1100 ms after the 5th. */
export const READ_STAFF_TIMING = { nextMs: 1150, endMs: 1100 } as const;

export function useReadStaffRound(level: number, onEnd: (totalMisses: number) => void): NoteSession {
  return useNoteSession({ mode: 'readStaff', level, ...READ_STAFF_TIMING, onEnd });
}

const levelsOf = (clef: Clef) => LEVELS.readStaff.filter((l) => (l.clef ?? 'treble') === clef);

/** The clef toggle exists once the first bass level is open. */
export function bassUnlocked(progress: Progress): boolean {
  const first = levelsOf('bass')[0];
  return !!first && isLevelUnlocked(progress, 'readStaff', first.index);
}

/** Level to jump to when switching clef: the same step in the other clef if open, else the highest open one. */
export function levelForClef(progress: Progress, current: LevelDef, clef: Clef): number | null {
  if ((current.clef ?? 'treble') === clef) return current.index;
  const rank = levelsOf(current.clef ?? 'treble').findIndex((l) => l.index === current.index);
  const open = levelsOf(clef).filter((l) => isLevelUnlocked(progress, 'readStaff', l.index));
  if (!open.length) return null;
  return (open.find((l) => l.index === levelsOf(clef)[rank]?.index) ?? open[open.length - 1]!).index;
}
