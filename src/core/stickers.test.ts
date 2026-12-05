import type { Progress } from '../state/types';
import { awardSticker, STICKERS, stickerById, stickerLabel } from './stickers';

const empty = (stickers: string[] = []): Progress => ({ levels: {}, stickers, celebratedUnlocks: [] });

test('catalog: 24 unique stickers, board colors', () => {
  expect(STICKERS).toHaveLength(24);
  expect(new Set(STICKERS.map((s) => s.id)).size).toBe(24);
  expect(STICKERS.slice(0, 9).map((s) => [s.label, s.fill, s.glyph])).toEqual([
    ['Leo', '#FFB547', ''], ['Do', '#FF5A5F', '♪'], ['Re', '#FF9F1C', '♪'],
    ['Sol clef', '#CFE8B8', '𝄞'], ['Mi', '#FFD23F', '♪'], ['Kiki', '#FF6B6B', ''],
    ['Fa clef', '#E2D6B4', '𝄢'], ['Fa', '#3DDC84', '♪'], ['Sol', '#2EC4B6', '♪'],
  ]);
  expect(stickerById('note-G')?.label).toBe('Sol');
});

test('labels follow notation', () => {
  expect(stickerLabel(stickerById('note-C')!, 'letters')).toBe('C');
  expect(stickerLabel(stickerById('chord-Am')!, 'letters')).toBe('Am chord');
  expect(stickerLabel(stickerById('animal-leo')!, 'letters')).toBe('Leo');
});

test('award prefers the mode animal, then related stickers, then anything', () => {
  expect(awardSticker(empty(), { mode: 'findKey', level: 0 })).toBe('animal-leo');
  expect(awardSticker(empty(['animal-leo']), { mode: 'findKey', level: 0 })).toBe('note-C');
  expect(awardSticker(empty(['animal-leo', 'note-C', 'note-D', 'note-E']), { mode: 'findKey', level: 0 })).toBe('clef-sol');
  expect(awardSticker(empty(), { mode: 'echo', level: 0 })).toBe('animal-ella');
  expect(awardSticker(empty(['animal-momo']), { mode: 'chordPicnic', level: 0 })).toBe('chord-C');
});

test('book full → null', () => {
  expect(awardSticker(empty(STICKERS.map((s) => s.id)), { mode: 'findKey', level: 0 })).toBeNull();
});
