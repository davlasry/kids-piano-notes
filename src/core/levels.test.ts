import { getLevel, keyLabels, LEVELS } from './levels';
import { RANGE_BASS, RANGE_TREBLE } from './notes';
import type { ModeId } from './types';

const modes = Object.keys(LEVELS) as ModeId[];

test('every level is well-formed', () => {
  for (const m of modes) {
    expect(LEVELS[m].length).toBeGreaterThan(0);
    LEVELS[m].forEach((l, i) => {
      expect(l.id).toBe(`${m}:${i}`);
      expect(l.index).toBe(i);
      expect(l.pool.length).toBeGreaterThan(0);
      if (l.kind === 'note' || l.kind === 'sequence' || l.kind === 'lesson') for (const p of l.pool) expect(l.keys).toContain(p);
      expect(l.roundsPerSession).toBeGreaterThan(0);
      if (l.seqLengths) expect(l.seqLengths).toHaveLength(l.roundsPerSession);
    });
  }
});

test('note subsets grow Do Re Mi → +Fa Sol → all 7', () => {
  expect(LEVELS.findKey.map((l) => l.pool.length)).toEqual([3, 5, 7, 7, 7]);
  expect(LEVELS.findKey[0]!.pool).toEqual(['C4', 'D4', 'E4']);
  expect(LEVELS.findKey.map((l) => l.labels)).toEqual(['both', 'one', 'one', 'dot', 'hidden']);
});

test('echo starts with 3 big pads Do Mi Sol, later full keyboard', () => {
  const [l0] = LEVELS.echo;
  expect(l0!.input).toBe('pads');
  expect(l0!.keys).toEqual(['C4', 'E4', 'G4']);
  expect(l0!.seqLengths![0]).toBe(1);
  expect(LEVELS.echo.at(-1)!.keys).toEqual(RANGE_TREBLE);
  expect(Math.max(...LEVELS.echo.flatMap((l) => l.seqLengths!))).toBe(3);
});

test('readStaff: treble levels then bass', () => {
  expect(LEVELS.readStaff.map((l) => l.clef)).toEqual(['treble', 'treble', 'treble', 'bass', 'bass', 'bass']);
  expect(LEVELS.readStaff[5]!.pool).toEqual(RANGE_BASS);
});

test('frog bridge one level per song, chord picnic stages', () => {
  expect(LEVELS.frogBridge.map((l) => l.song)).toEqual(['mary', 'frereJacques', 'twinkle']);
  expect(LEVELS.chordPicnic.map((l) => l.kind)).toEqual(['chord', 'chord', 'pickChord', 'quality']);
  expect(LEVELS.chordPicnic[0]!.chords).toEqual(['C', 'F', 'G']);
  expect(LEVELS.chordPicnic[1]!.chords).toContain('Am');
  expect(LEVELS.clefs).toHaveLength(1);
});

test('getLevel clamps', () => {
  expect(getLevel('findKey', 99).index).toBe(4);
  expect(getLevel('findKey', -3).index).toBe(0);
});

test('keyLabels maps fade levels to keyboard props', () => {
  expect(keyLabels('both', 'solfege')).toEqual({ notation: 'solfege', subNotation: 'letters', showDots: true });
  expect(keyLabels('both', 'letters')).toEqual({ notation: 'letters', subNotation: 'solfege', showDots: true });
  expect(keyLabels('one', 'letters')).toEqual({ notation: 'letters', showDots: true });
  expect(keyLabels('dot', 'solfege')).toEqual({ notation: 'hidden', showDots: true });
  expect(keyLabels('hidden', 'solfege')).toEqual({ notation: 'hidden', showDots: false });
});
