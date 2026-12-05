import { getLevel } from '../../core/levels';
import { parsePitch, type Notation, type Pitch } from '../../core/notes';
import { makeRounds } from '../../core/rounds';

/** Lesson order from LEVELS.clefs: Sol line (G4), Fa line (F3), middle Do (C4). */
export function lessonSteps(level: number): Pitch[] {
  return makeRounds(getLevel('clefs', level), 'clefs').map((r) => r.expected[0]!);
}

/** Index of the first step not met yet, or -1 when the lesson is done. */
export function nextStep(steps: Pitch[], met: readonly Pitch[]): number {
  return steps.findIndex((p) => !met.includes(p));
}

/** Clip spoken when a step lights up: the note's name, except middle Do which gets its "home tree" line. */
export function introVoice(p: Pitch, notation: Exclude<Notation, 'hidden'>): string {
  if (p === 'C4') return 'say.doIsTheHomeTree';
  const { id } = parsePitch(p);
  return notation === 'letters' ? `note.letter.${id}` : `note.solfege.${id}`;
}
