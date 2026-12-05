import { CHORDS, type ChordQuality } from '../../core/chords';
import type { Pitch } from '../../core/notes';
import { judge, judgeChordPick, judgeQuality, type GameRound } from '../../core/rounds';
import { shouldHint } from '../../core/scoring';
import type { ChordId } from '../../core/types';

export interface RoundState {
  /** Chord keys found so far (build) or all chord keys once the right card is picked. */
  hit: Pitch[];
  /** Last friend to land: drives the drop + staff pop. */
  last: Pitch | null;
  misses: number;
  complete: boolean;
}

export const freshRound = (): RoundState => ({ hit: [], last: null, misses: 0, complete: false });

export type TapOutcome = 'seat' | 'complete' | 'wrong' | 'noop';

/** Build rounds: a chord key seats its friend, any other key is a gentle miss; taps after completion are free play. */
export function tapKey(round: GameRound, s: RoundState, p: Pitch): { state: RoundState; outcome: TapOutcome } {
  if (s.complete) return { state: s, outcome: 'noop' };
  const inChord = round.expected.includes(p);
  if (!inChord) return { state: { ...s, misses: s.misses + 1 }, outcome: 'wrong' };
  if (s.hit.includes(p)) return { state: s, outcome: 'noop' };
  const hit = [...s.hit, p];
  const complete = judge(round, hit) === 'correct';
  return { state: { ...s, hit, last: p, complete }, outcome: complete ? 'complete' : 'seat' };
}

/** Pick / quality rounds: right answer seats every friend at once. */
export function pickAnswer(round: GameRound, s: RoundState, pick: ChordId | ChordQuality): { state: RoundState; correct: boolean } {
  if (s.complete) return { state: s, correct: false };
  const correct =
    round.kind === 'quality' ? judgeQuality(round, pick as ChordQuality) === 'correct' : judgeChordPick(round, pick as ChordId) === 'correct';
  if (!correct) return { state: { ...s, misses: s.misses + 1 }, correct };
  return { state: { ...s, hit: [...round.expected], last: null, complete: true }, correct };
}

/** Level 0 always glows the chord keys (board default); later levels only after repeated misses. */
export function glowKeys(level: number, round: GameRound, s: RoundState): Pitch[] {
  if (round.kind !== 'chord') return [];
  if (level > 0 && !shouldHint(s.misses)) return [];
  return round.expected.filter((p) => !s.hit.includes(p));
}

export function chordOf(round: GameRound): ChordId {
  return round.prompt as ChordId;
}

export function chordPitches(id: ChordId): Pitch[] {
  return [...CHORDS[id].pitches];
}
