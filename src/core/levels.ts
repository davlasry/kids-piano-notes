import { RANGE_BASS, RANGE_CHORDS, RANGE_TREBLE, type Notation, type Pitch } from './notes';
import type { ChordId, Clef, ModeId } from './types';
import { songById, type SongId } from './songs';

/** Key labels fade by level: both notations → one → color dot → nothing. */
export type LabelMode = 'both' | 'one' | 'dot' | 'hidden';

export type RoundKind =
  | 'note' // one pitch prompt → tap its key
  | 'sequence' // repeat/play several pitches in order (echo, frog bridge)
  | 'chord' // build a chord: tap its 3 keys in any order
  | 'pickChord' // hear a chord → pick it among a few chord cards
  | 'quality' // hear a chord → happy (major) or sad (minor)
  | 'lesson'; // scripted clef lesson: prompts come in fixed order

export interface LevelDef {
  /** `${mode}:${index}` — same key Progress.levels uses. */
  id: string;
  mode: ModeId;
  index: number;
  labels: LabelMode;
  kind: RoundKind;
  /** Pitches that can be asked. */
  pool: Pitch[];
  /** Keys (or pads) shown, left → right. */
  keys: Pitch[];
  input: 'pads' | 'keyboard';
  clef?: Clef;
  /** Echo: sequence length per round (length = roundsPerSession). */
  seqLengths?: number[];
  song?: SongId;
  chords?: ChordId[];
  /** Fruit parade starting speed multiplier. */
  speed?: number;
  roundsPerSession: number;
}

const T3 = whitePrefix(RANGE_TREBLE, 3);
const T5 = whitePrefix(RANGE_TREBLE, 5);
const T7 = RANGE_TREBLE;
const B3 = whitePrefix(RANGE_BASS, 3);
const B5 = whitePrefix(RANGE_BASS, 5);
const B7 = RANGE_BASS;

function whitePrefix(range: Pitch[], n: number): Pitch[] {
  return range.slice(0, n);
}

type Draft = Omit<LevelDef, 'id' | 'mode' | 'index' | 'roundsPerSession'> & { roundsPerSession?: number };

const DRAFTS: Record<ModeId, Draft[]> = {
  findKey: [
    { kind: 'note', labels: 'both', pool: T3, keys: T7, input: 'keyboard' },
    { kind: 'note', labels: 'one', pool: T5, keys: T7, input: 'keyboard' },
    { kind: 'note', labels: 'one', pool: T7, keys: T7, input: 'keyboard' },
    { kind: 'note', labels: 'dot', pool: T7, keys: T7, input: 'keyboard' },
    { kind: 'note', labels: 'hidden', pool: T7, keys: T7, input: 'keyboard' },
  ],
  echo: [
    { kind: 'sequence', labels: 'one', pool: ['C4', 'E4', 'G4'], keys: ['C4', 'E4', 'G4'], input: 'pads', seqLengths: [1, 1, 1, 1, 1] },
    { kind: 'sequence', labels: 'one', pool: ['C4', 'E4', 'G4'], keys: ['C4', 'E4', 'G4'], input: 'pads', seqLengths: [1, 2, 2, 2, 2] },
    { kind: 'sequence', labels: 'dot', pool: T5, keys: T7, input: 'keyboard', seqLengths: [2, 2, 2, 3, 3] },
    { kind: 'sequence', labels: 'dot', pool: T7, keys: T7, input: 'keyboard', seqLengths: [3, 3, 3, 3, 3] },
  ],
  // Sol line (treble), Fa line (bass), middle Do — taught in this order on 3 pads.
  clefs: [{ kind: 'lesson', labels: 'both', pool: ['G4', 'F3', 'C4'], keys: ['F3', 'C4', 'G4'], input: 'pads', roundsPerSession: 3 }],
  readStaff: [
    { kind: 'note', labels: 'both', pool: T3, keys: T7, input: 'keyboard', clef: 'treble' },
    { kind: 'note', labels: 'one', pool: T5, keys: T7, input: 'keyboard', clef: 'treble' },
    { kind: 'note', labels: 'dot', pool: T7, keys: T7, input: 'keyboard', clef: 'treble' },
    { kind: 'note', labels: 'one', pool: B3, keys: B7, input: 'keyboard', clef: 'bass' },
    { kind: 'note', labels: 'one', pool: B5, keys: B7, input: 'keyboard', clef: 'bass' },
    { kind: 'note', labels: 'dot', pool: B7, keys: B7, input: 'keyboard', clef: 'bass' },
  ],
  // One round = the whole tune; each correct key is one hop.
  frogBridge: (['mary', 'frereJacques', 'twinkle'] as const).map((song) => ({
    kind: 'sequence' as const,
    labels: 'one' as const,
    pool: [...new Set(songById(song).pitches)],
    keys: T7,
    input: 'keyboard' as const,
    clef: 'treble' as const,
    song,
    roundsPerSession: 1,
  })),
  fruitParade: [
    { kind: 'note', labels: 'one', pool: T3, keys: T7, input: 'keyboard', clef: 'treble', speed: 1 },
    { kind: 'note', labels: 'one', pool: T5, keys: T7, input: 'keyboard', clef: 'treble', speed: 1 },
    { kind: 'note', labels: 'dot', pool: T7, keys: T7, input: 'keyboard', clef: 'treble', speed: 1.25 },
  ],
  chordPicnic: [
    { kind: 'chord', labels: 'one', pool: RANGE_CHORDS, keys: RANGE_CHORDS, input: 'keyboard', clef: 'treble', chords: ['C', 'F', 'G'] },
    { kind: 'chord', labels: 'one', pool: RANGE_CHORDS, keys: RANGE_CHORDS, input: 'keyboard', clef: 'treble', chords: ['C', 'F', 'G', 'Am'] },
    { kind: 'pickChord', labels: 'one', pool: RANGE_CHORDS, keys: RANGE_CHORDS, input: 'keyboard', clef: 'treble', chords: ['C', 'F', 'G', 'Am'] },
    { kind: 'quality', labels: 'one', pool: RANGE_CHORDS, keys: RANGE_CHORDS, input: 'keyboard', clef: 'treble', chords: ['C', 'F', 'G', 'Am'] },
  ],
};

export const LEVELS: Record<ModeId, LevelDef[]> = Object.fromEntries(
  Object.entries(DRAFTS).map(([mode, drafts]) => [
    mode,
    drafts.map((d, index) => ({ roundsPerSession: 5, ...d, id: levelKey(mode as ModeId, index), mode: mode as ModeId, index })),
  ]),
) as Record<ModeId, LevelDef[]>;

export function levelKey(mode: ModeId, index: number): string {
  return `${mode}:${index}`;
}

/** Clamps out-of-range indexes (deep links) to the nearest real level. */
export function getLevel(mode: ModeId, index: number): LevelDef {
  const list = LEVELS[mode];
  const i = Math.min(Math.max(0, Math.floor(index) || 0), list.length - 1);
  return list[i]!;
}

export interface KeyLabelProps {
  notation: Notation;
  subNotation?: Notation;
  showDots: boolean;
}

/** Maps a level's label mode + the parent's notation setting to Keyboard props. */
export function keyLabels(labels: LabelMode, notation: Exclude<Notation, 'hidden'>): KeyLabelProps {
  switch (labels) {
    case 'both':
      if (notation === 'both') return { notation: 'solfege', subNotation: 'letters', showDots: true };
      return { notation, subNotation: notation === 'solfege' ? 'letters' : 'solfege', showDots: true };
    case 'one':
      return { notation, showDots: true };
    case 'dot':
      return { notation: 'hidden', showDots: true };
    case 'hidden':
      return { notation: 'hidden', showDots: false };
  }
}
