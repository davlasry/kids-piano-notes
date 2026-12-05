import type { NoteId, Pitch } from './notes';

export type ModeId = 'findKey' | 'echo' | 'clefs' | 'readStaff' | 'frogBridge' | 'fruitParade' | 'chordPicnic';
export type ChordId = 'C' | 'F' | 'G' | 'Am';
export type Clef = 'treble' | 'bass';
export type Verdict = 'correct' | 'partial' | 'wrong';

/** Contract between modes and core. */
export interface Round {
  prompt: Pitch | Pitch[] | ChordId;
  choices: Pitch[];
  expected: Pitch[];
}

export type Judge = (round: Round, input: Pitch[]) => Verdict;

export type { NoteId, Pitch };
