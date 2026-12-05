import { solfegeName } from '../i18n';

export const NOTE_IDS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
export type NoteId = (typeof NOTE_IDS)[number];

export type Octave = 3 | 4 | 5;
/** Concrete pitch, e.g. "C4" (middle Do). Range used by the game: C3–D5. */
export type Pitch = `${NoteId}${Octave}`;

export type Notation = 'solfege' | 'letters' | 'both' | 'hidden';

export interface NoteInfo {
  id: NoteId;
  solfege: string;
  letter: string;
  color: string;
  /** Darker edge used for pad/button bottom shadows. */
  edge: string;
  /** Semitones above C. */
  semitone: number;
}

export const NOTES: Record<NoteId, NoteInfo> = {
  C: { id: 'C', solfege: 'Do', letter: 'C', color: '#FF5A5F', edge: '#B8383D', semitone: 0 },
  D: { id: 'D', solfege: 'Re', letter: 'D', color: '#FF9F1C', edge: '#B86E0A', semitone: 2 },
  E: { id: 'E', solfege: 'Mi', letter: 'E', color: '#FFD23F', edge: '#C79A10', semitone: 4 },
  F: { id: 'F', solfege: 'Fa', letter: 'F', color: '#3DDC84', edge: '#1F9E58', semitone: 5 },
  G: { id: 'G', solfege: 'Sol', letter: 'G', color: '#2EC4B6', edge: '#1A8C82', semitone: 7 },
  A: { id: 'A', solfege: 'La', letter: 'A', color: '#4D96FF', edge: '#2A64C2', semitone: 9 },
  B: { id: 'B', solfege: 'Si', letter: 'B', color: '#9B5DE5', edge: '#6A35AE', semitone: 11 },
};

export function pitch(id: NoteId, octave: Octave): Pitch {
  return `${id}${octave}`;
}

export function parsePitch(p: Pitch): { id: NoteId; octave: Octave } {
  return { id: p[0] as NoteId, octave: Number(p[1]) as Octave };
}

export function noteOf(p: Pitch): NoteInfo {
  return NOTES[parsePitch(p).id];
}

export function midi(p: Pitch): number {
  const { id, octave } = parsePitch(p);
  return 12 * (octave + 1) + NOTES[id].semitone;
}

export function hz(p: Pitch): number {
  return 440 * Math.pow(2, (midi(p) - 69) / 12);
}

/** Diatonic step index (C0 = 0). Staff position math uses this. */
export function diatonicIndex(p: Pitch): number {
  const { id, octave } = parsePitch(p);
  return octave * 7 + NOTE_IDS.indexOf(id);
}

export function noteName(id: NoteId, notation: Notation): string {
  const n = NOTES[id];
  switch (notation) {
    case 'solfege':
      return solfegeName(id);
    case 'letters':
      return n.letter;
    case 'both':
      return `${solfegeName(id)} ${n.letter}`;
    case 'hidden':
      return '';
  }
}

/** White keys from `from` to `to` inclusive, e.g. whiteKeys('C4','B4'). */
export function whiteKeys(from: Pitch, to: Pitch): Pitch[] {
  const out: Pitch[] = [];
  for (let i = diatonicIndex(from); i <= diatonicIndex(to); i++) {
    const octave = Math.floor(i / 7) as Octave;
    out.push(`${NOTE_IDS[i % 7]!}${octave}`);
  }
  return out;
}

export const RANGE_TREBLE = whiteKeys('C4', 'B4');
export const RANGE_BASS = whiteKeys('C3', 'B3');
export const RANGE_CHORDS = whiteKeys('C4', 'D5');
