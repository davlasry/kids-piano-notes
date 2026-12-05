import { CHORDS } from './chords';
import { getLevel, LEVELS } from './levels';
import { judge, judgeChordPick, judgeQuality, makeRounds, nextExpected, promptPitches } from './rounds';
import type { ChordId, ModeId, Round } from './types';

const allLevels = (Object.keys(LEVELS) as ModeId[]).flatMap((m) => LEVELS[m]);

test('deterministic per seed, right length, answers within keys', () => {
  for (const level of allLevels) {
    for (const seed of [1, 2, 'x']) {
      const a = makeRounds(level, seed);
      expect(makeRounds(level, seed)).toEqual(a);
      expect(a).toHaveLength(level.roundsPerSession);
      for (const r of a) for (const p of r.expected) expect(r.choices).toContain(p);
    }
  }
});

test('note rounds: no immediate repeats and spread across the pool', () => {
  for (let seed = 0; seed < 200; seed++) {
    for (const level of [getLevel('findKey', 0), getLevel('findKey', 2), getLevel('readStaff', 3), getLevel('fruitParade', 1)]) {
      const prompts = makeRounds(level, seed).map((r) => r.prompt);
      prompts.forEach((p, i) => i > 0 && expect(p).not.toBe(prompts[i - 1]));
      expect(new Set(prompts).size).toBe(Math.min(level.pool.length, level.roundsPerSession));
    }
  }
});

test('echo: sequence lengths follow the level, no back-to-back notes or identical rounds', () => {
  for (let seed = 0; seed < 100; seed++) {
    for (const level of LEVELS.echo) {
      const rounds = makeRounds(level, seed);
      expect(rounds.map((r) => r.expected.length)).toEqual(level.seqLengths);
      rounds.forEach((r, i) => {
        r.expected.forEach((p, k) => k > 0 && expect(p).not.toBe(r.expected[k - 1]));
        if (i > 0) expect(r.expected.join()).not.toBe(rounds[i - 1]!.expected.join());
      });
    }
  }
});

test('frog bridge: one round with the whole song; lesson keeps order', () => {
  const [r] = makeRounds(getLevel('frogBridge', 0), 1);
  expect(r!.expected).toEqual(['E4', 'D4', 'C4', 'D4', 'E4']);
  expect(makeRounds(getLevel('clefs', 0), 9).map((x) => x.prompt)).toEqual(['G4', 'F3', 'C4']);
});

test('chord levels: Am level features Am, pick offers 3 cards incl. answer, quality balanced', () => {
  for (let seed = 0; seed < 100; seed++) {
    expect(makeRounds(getLevel('chordPicnic', 1), seed).some((r) => r.prompt === 'Am')).toBe(true);
    for (const r of makeRounds(getLevel('chordPicnic', 2), seed)) {
      expect(r.chordChoices).toHaveLength(3);
      expect(r.chordChoices).toContain(r.prompt);
      expect(new Set(r.chordChoices).size).toBe(3);
    }
    const q = makeRounds(getLevel('chordPicnic', 3), seed);
    const minors = q.filter((r) => r.quality === 'minor').length;
    expect(minors).toBeGreaterThanOrEqual(2);
    expect(minors).toBeLessThanOrEqual(3);
    q.forEach((r, i) => i > 0 && r.quality === 'major' && expect(r.prompt).not.toBe(q[i - 1]!.prompt));
  }
});

test('judge: single note and sequences use prefixes', () => {
  const note: Round = { prompt: 'E4', choices: [], expected: ['E4'] };
  expect(judge(note, ['E4'])).toBe('correct');
  expect(judge(note, ['D4'])).toBe('wrong');
  const seq: Round = { prompt: ['C4', 'E4', 'G4'], choices: [], expected: ['C4', 'E4', 'G4'] };
  expect(judge(seq, [])).toBe('partial');
  expect(judge(seq, ['C4'])).toBe('partial');
  expect(judge(seq, ['C4', 'G4'])).toBe('wrong');
  expect(judge(seq, ['C4', 'E4', 'G4'])).toBe('correct');
  expect(judge(seq, ['C4', 'E4', 'G4', 'G4'])).toBe('wrong');
  expect(nextExpected(seq, ['C4'])).toBe('E4');
  expect(nextExpected(seq, ['C4', 'E4', 'G4'])).toBeNull();
});

test('judge: chords in any order (plain Round inferred from ChordId prompt)', () => {
  const chord: Round = { prompt: 'F', choices: [], expected: [...CHORDS.F.pitches] };
  expect(judge(chord, ['C5'])).toBe('partial');
  expect(judge(chord, ['C5', 'F4', 'A4'])).toBe('correct');
  expect(judge(chord, ['C5', 'D5'])).toBe('wrong');
  expect(nextExpected(chord, ['F4'])).toBe('A4');
  expect(promptPitches(chord)).toEqual(['F4', 'A4', 'C5']);
  expect(promptPitches(note())).toEqual(['E4']);
});

test('chord pick and quality judges', () => {
  const pick = makeRounds(getLevel('chordPicnic', 2), 3)[0]!;
  expect(judgeChordPick(pick, pick.prompt as ChordId)).toBe('correct');
  const wrongPick = pick.chordChoices!.find((c) => c !== pick.prompt)!;
  expect(judgeChordPick(pick, wrongPick)).toBe('wrong');
  expect(judge(pick, [...CHORDS[wrongPick].pitches])).toBe('wrong');
  const q = makeRounds(getLevel('chordPicnic', 3), 3)[0]!;
  expect(judgeQuality(q, q.quality!)).toBe('correct');
  expect(judgeQuality(q, q.quality === 'major' ? 'minor' : 'major')).toBe('wrong');
});

function note(): Round {
  return { prompt: 'E4', choices: [], expected: ['E4'] };
}
