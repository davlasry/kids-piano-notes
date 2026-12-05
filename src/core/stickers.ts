import type { AnimalId } from '../characters/types';
import type { Progress } from '../state/types';
import { t, type StringKey } from '../i18n';
import { CHORDS, chordColor, chordName } from './chords';
import { getLevel } from './levels';
import { NOTES, noteName, parsePitch, type Notation, type NoteId } from './notes';
import type { ChordId, ModeId } from './types';

export interface Sticker {
  id: string;
  label: string;
  /** Circle fill behind the glyph. */
  fill: string;
  /** Noto Music glyph; '' for animals (render the character instead). */
  glyph: string;
  animal?: AnimalId;
  note?: NoteId;
  chord?: ChordId;
  /** Modes whose sessions prefer this sticker. */
  modes: ModeId[];
}

const NOTE_MODES: ModeId[] = ['findKey', 'echo', 'readStaff', 'frogBridge', 'fruitParade'];

const note = (id: NoteId): Sticker => ({
  id: `note-${id}`,
  label: NOTES[id].solfege,
  fill: NOTES[id].color,
  glyph: '♪',
  note: id,
  modes: NOTE_MODES,
});

const chord = (id: ChordId): Sticker => ({
  id: `chord-${id}`,
  label: `${NOTES[CHORDS[id].root].solfege}${CHORDS[id].quality === 'minor' ? ' m' : ''} chord`,
  fill: chordColor(id),
  glyph: '♫',
  chord: id,
  modes: ['chordPicnic'],
});

/** "Jungle friends" book, 24 stickers. First 9 match the JStickers board order and colors. */
export const STICKERS: readonly Sticker[] = [
  { id: 'animal-leo', label: 'Leo', fill: '#FFB547', glyph: '', animal: 'lion', modes: ['findKey'] },
  note('C'),
  note('D'),
  { id: 'clef-sol', label: 'Sol clef', fill: '#CFE8B8', glyph: '𝄞', modes: ['clefs', 'readStaff'] },
  note('E'),
  { id: 'animal-kiki', label: 'Kiki', fill: '#FF6B6B', glyph: '', animal: 'parrot', modes: ['readStaff', 'clefs'] },
  { id: 'clef-fa', label: 'Fa clef', fill: '#E2D6B4', glyph: '𝄢', modes: ['clefs', 'readStaff'] },
  note('F'),
  note('G'),
  note('A'),
  note('B'),
  { id: 'animal-ella', label: 'Ella', fill: '#B7C4D9', glyph: '', animal: 'elephant', modes: ['echo'] },
  { id: 'animal-frog', label: 'Frog', fill: '#3DDC84', glyph: '', animal: 'frog', modes: ['frogBridge'] },
  { id: 'animal-momo', label: 'Momo', fill: '#C79A6B', glyph: '', animal: 'monkey', modes: ['fruitParade', 'chordPicnic'] },
  chord('C'),
  chord('F'),
  chord('G'),
  chord('Am'),
  { id: 'extra-home-tree', label: 'Home tree', fill: '#8CC77A', glyph: '♩', modes: ['clefs'] },
  { id: 'extra-song', label: 'Song', fill: '#FFD9A8', glyph: '♫', modes: ['frogBridge'] },
  { id: 'extra-star', label: 'Star', fill: '#FFC940', glyph: '★', modes: [] },
  { id: 'extra-firefly', label: 'Firefly', fill: '#FFF3A3', glyph: '✦', modes: ['fruitParade'] },
  { id: 'extra-sharp', label: 'Sharp', fill: '#D9C8F2', glyph: '♯', modes: [] },
  { id: 'extra-flat', label: 'Flat', fill: '#BFE3F7', glyph: '♭', modes: [] },
];

export const STICKER_TOTAL = STICKERS.length;

export function stickerById(id: string): Sticker | undefined {
  return STICKERS.find((s) => s.id === id);
}

/** Note/chord stickers follow the notation setting ("Do" / "C"); others keep their name. */
const EXTRA_KEYS: Record<string, StringKey> = {
  'clef-sol': 'sticker.clefSol',
  'clef-fa': 'sticker.clefFa',
  'extra-home-tree': 'sticker.homeTree',
  'extra-song': 'sticker.song',
  'extra-star': 'sticker.star',
  'extra-firefly': 'sticker.firefly',
  'extra-sharp': 'sticker.sharp',
  'extra-flat': 'sticker.flat',
};

export function stickerLabel(s: Sticker, notation: Exclude<Notation, 'hidden'>): string {
  const one = notation === 'both' ? 'solfege' : notation;
  if (s.note) return noteName(s.note, one);
  if (s.chord) return t('chord.named', { name: chordName(s.chord, one) });
  if (s.animal) return t(`name.${s.animal}`);
  const key = EXTRA_KEYS[s.id];
  return key ? t(key) : s.label;
}

function relevance(s: Sticker, mode: ModeId, level: number): number {
  if (!s.modes.includes(mode)) return 0;
  const def = getLevel(mode, level);
  if (s.note && !def.pool.some((p) => parsePitch(p).id === s.note)) return 0;
  if (s.chord && !def.chords?.includes(s.chord)) return 0;
  return s.animal ? 2 : 1;
}

/**
 * Next sticker for a finished session, or null when the book is full.
 * Deterministic: the mode's animal first, then stickers tied to what was played, then catalog order.
 */
export function awardSticker(progress: Progress, session: { mode: ModeId; level: number }): string | null {
  const open = STICKERS.filter((s) => !progress.stickers.includes(s.id));
  if (open.length === 0) return null;
  let best = open[0]!;
  let bestScore = relevance(best, session.mode, session.level);
  for (const s of open) {
    const r = relevance(s, session.mode, session.level);
    if (r > bestScore) {
      best = s;
      bestScore = r;
    }
  }
  return best.id;
}

