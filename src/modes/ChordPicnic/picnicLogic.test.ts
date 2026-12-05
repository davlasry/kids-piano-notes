import { describe, expect, it } from 'vitest';
import { getLevel } from '../../core/levels';
import { makeRounds, type GameRound } from '../../core/rounds';
import { freshRound, glowKeys, pickAnswer, tapKey } from './picnicLogic';

const buildRound: GameRound = { kind: 'chord', prompt: 'C', choices: [], expected: ['C4', 'E4', 'G4'] };

describe('tapKey', () => {
  it('seats friends in any order and completes on the third', () => {
    let s = freshRound();
    const outcomes = (['G4', 'C4', 'E4'] as const).map((p) => {
      const r = tapKey(buildRound, s, p);
      s = r.state;
      return r.outcome;
    });
    expect(outcomes).toEqual(['seat', 'seat', 'complete']);
    expect(s.complete).toBe(true);
    expect(s.last).toBe('E4');
  });

  it('counts a miss for a key outside the chord and keeps seated friends', () => {
    const seated = tapKey(buildRound, freshRound(), 'C4').state;
    const r = tapKey(buildRound, seated, 'D4');
    expect(r.outcome).toBe('wrong');
    expect(r.state.misses).toBe(1);
    expect(r.state.hit).toEqual(['C4']);
  });

  it('treats repeat and post-completion taps as free play', () => {
    const seated = tapKey(buildRound, freshRound(), 'C4').state;
    expect(tapKey(buildRound, seated, 'C4').outcome).toBe('noop');
    const done = { ...seated, complete: true };
    expect(tapKey(buildRound, done, 'D4')).toEqual({ state: done, outcome: 'noop' });
  });
});

describe('pickAnswer', () => {
  it('seats the whole chord on the right card', () => {
    const round: GameRound = { kind: 'pickChord', prompt: 'F', choices: [], expected: ['F4', 'A4', 'C5'], chordChoices: ['C', 'F', 'G'] };
    expect(pickAnswer(round, freshRound(), 'G').state.misses).toBe(1);
    const r = pickAnswer(round, freshRound(), 'F');
    expect(r.correct).toBe(true);
    expect(r.state.hit).toEqual(['F4', 'A4', 'C5']);
  });

  it('judges happy vs sad on quality rounds', () => {
    const round: GameRound = { kind: 'quality', prompt: 'Am', choices: [], expected: ['C4', 'E4', 'A4'], quality: 'minor' };
    expect(pickAnswer(round, freshRound(), 'major').correct).toBe(false);
    expect(pickAnswer(round, freshRound(), 'minor').correct).toBe(true);
  });
});

describe('glowKeys', () => {
  it('always glows unseated chord keys on level 0', () => {
    const s = tapKey(buildRound, freshRound(), 'E4').state;
    expect(glowKeys(0, buildRound, s)).toEqual(['C4', 'G4']);
  });

  it('glows on later levels only after two misses', () => {
    expect(glowKeys(1, buildRound, freshRound())).toEqual([]);
    expect(glowKeys(1, buildRound, { ...freshRound(), misses: 2 })).toEqual(['C4', 'E4', 'G4']);
  });
});

describe('levels', () => {
  it('runs 5 rounds per session with the level kinds', () => {
    const kinds = [0, 1, 2, 3].map((i) => makeRounds(getLevel('chordPicnic', i), 1));
    expect(kinds.every((r) => r.length === 5)).toBe(true);
    expect(kinds.map((r) => r[0]!.kind)).toEqual(['chord', 'chord', 'pickChord', 'quality']);
  });
});
