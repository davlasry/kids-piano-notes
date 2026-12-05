import { CHORDS, CHORD_IDS, chordName, isChordId } from './chords';
import { RANGE_CHORDS } from './notes';

test('every chord fits the 9-key picnic keyboard', () => {
  for (const id of CHORD_IDS) for (const p of CHORDS[id].pitches) expect(RANGE_CHORDS).toContain(p);
});

test('triads and quality', () => {
  expect(CHORDS.C.pitches).toEqual(['C4', 'E4', 'G4']);
  expect(CHORDS.F.pitches).toEqual(['F4', 'A4', 'C5']);
  expect(CHORDS.G.pitches).toEqual(['G4', 'B4', 'D5']);
  expect(new Set(CHORDS.Am.pitches.map((p) => p[0]))).toEqual(new Set(['A', 'C', 'E']));
  expect(CHORDS.Am.quality).toBe('minor');
  expect(CHORDS.G.quality).toBe('major');
});

test('names per notation', () => {
  expect(chordName('C', 'solfege')).toBe('Do');
  expect(chordName('Am', 'solfege')).toBe('La m');
  expect(chordName('Am', 'letters')).toBe('Am');
  expect(chordName('G', 'both')).toBe('Sol G');
  expect(chordName('F', 'hidden')).toBe('');
  expect(isChordId('Am')).toBe(true);
  expect(isChordId('C4')).toBe(false);
});
