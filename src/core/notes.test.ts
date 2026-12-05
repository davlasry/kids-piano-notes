import { midi, whiteKeys, diatonicIndex, noteName, RANGE_CHORDS } from './notes';

test('midi numbers', () => {
  expect(midi('C4')).toBe(60);
  expect(midi('B3')).toBe(59);
  expect(midi('D5')).toBe(74);
});

test('white key ranges', () => {
  expect(whiteKeys('C4', 'B4')).toEqual(['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4']);
  expect(RANGE_CHORDS).toHaveLength(9);
  expect(diatonicIndex('C5') - diatonicIndex('C4')).toBe(7);
});

test('note names by notation', () => {
  expect(noteName('G', 'solfege')).toBe('Sol');
  expect(noteName('G', 'both')).toBe('Sol G');
  expect(noteName('G', 'hidden')).toBe('');
});
