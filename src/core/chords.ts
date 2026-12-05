import { solfegeName } from '../i18n';
import { NOTES, noteName, type Notation, type NoteId, type Pitch } from './notes';
import type { ChordId } from './types';

export type ChordQuality = 'major' | 'minor';

export interface ChordInfo {
  id: ChordId;
  root: NoteId;
  quality: ChordQuality;
  /** Low → high, all inside the 9-key picnic keyboard C4–D5. */
  pitches: [Pitch, Pitch, Pitch];
}

export const CHORD_IDS: readonly ChordId[] = ['C', 'F', 'G', 'Am'];

export const CHORDS: Record<ChordId, ChordInfo> = {
  C: { id: 'C', root: 'C', quality: 'major', pitches: ['C4', 'E4', 'G4'] },
  F: { id: 'F', root: 'F', quality: 'major', pitches: ['F4', 'A4', 'C5'] },
  G: { id: 'G', root: 'G', quality: 'major', pitches: ['G4', 'B4', 'D5'] },
  // Root position A4-C5-E5 needs E5 (off the 9-key keyboard), so Am uses its first inversion C4-E4-A4.
  Am: { id: 'Am', root: 'A', quality: 'minor', pitches: ['C4', 'E4', 'A4'] },
};

export function isChordId(x: unknown): x is ChordId {
  return typeof x === 'string' && (CHORD_IDS as readonly string[]).includes(x);
}

/** "Do" / "C" / "Do C"; minor: "La m" / "Am" / "La m Am". Hidden → ''. */
export function chordName(id: ChordId, notation: Notation): string {
  const c = CHORDS[id];
  const sol = solfegeName(c.root) + (c.quality === 'minor' ? ' m' : '');
  const abc = NOTES[c.root].letter + (c.quality === 'minor' ? 'm' : '');
  switch (notation) {
    case 'solfege':
      return sol;
    case 'letters':
      return abc;
    case 'both':
      return `${sol} ${abc}`;
    case 'hidden':
      return noteName(c.root, 'hidden');
  }
}

export function chordColor(id: ChordId): string {
  return NOTES[CHORDS[id].root].color;
}
