import { RANGE_TREBLE } from './notes';
import { SONGS, songById } from './songs';

test('songs are 4–6 white keys within C4–B4', () => {
  expect(SONGS).toHaveLength(3);
  for (const s of SONGS) {
    expect(s.pitches.length).toBeGreaterThanOrEqual(4);
    expect(s.pitches.length).toBeLessThanOrEqual(6);
    for (const p of s.pitches) expect(RANGE_TREBLE).toContain(p);
  }
  expect(songById('mary').pitches).toEqual(['E4', 'D4', 'C4', 'D4', 'E4']);
});
