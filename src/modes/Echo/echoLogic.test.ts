import { describe, expect, it } from 'vitest';
import { echoTitle, judgeTap, listenLabel, slotView, type EchoView } from './echoLogic';

const base: EchoView = { seq: ['C4', 'E4', 'G4'], got: 0, singing: -1, cue: false, sung: false, won: false, wrong: false, fresh: false };

describe('slotView', () => {
  it('fills slots up to the note being sung and pops the current one', () => {
    const v = { ...base, sung: true, singing: 1 };
    expect(slotView(v, 0)).toMatchObject({ filled: true, anim: 'none' });
    expect(slotView(v, 1)).toMatchObject({ filled: true, anim: 'pop' });
    expect(slotView(v, 2)).toMatchObject({ filled: false, anim: 'none' });
  });

  it('empties again after the song and the waiting slot breathes', () => {
    const v = { ...base, sung: true };
    expect(slotView(v, 0)).toMatchObject({ filled: false, anim: 'wait' });
    expect(slotView(v, 1).anim).toBe('none');
  });

  it('pops the fresh slot with sparks, and wobbles the waiting slot on a wrong tap', () => {
    expect(slotView({ ...base, sung: true, got: 1, fresh: true }, 0)).toEqual({ filled: true, anim: 'pop', sparks: true });
    expect(slotView({ ...base, sung: true, got: 1, wrong: true }, 1).anim).toBe('wobble');
  });
});

describe('labels', () => {
  it('follows the board copy', () => {
    expect(echoTitle(base, 'Kiki')).toBe('Kiki will sing 3 notes');
    expect(echoTitle({ ...base, seq: ['C4'] }, 'Kiki')).toBe('Kiki will sing 1 note');
    expect(echoTitle({ ...base, sung: true, singing: 0 }, 'Kiki')).toBe('Listen…');
    expect(echoTitle({ ...base, sung: true, cue: true }, 'Kiki')).toBe('Listen…');
    expect(echoTitle({ ...base, sung: true }, 'Kiki')).toBe('Your turn!');
    expect(echoTitle({ ...base, sung: true, won: true }, 'Kiki')).toBe('Perfect echo!');
    expect([listenLabel(base), listenLabel({ ...base, sung: true }), listenLabel({ ...base, won: true })]).toEqual([
      'Listen',
      'Hear again',
      'New song',
    ]);
  });
});

describe('judgeTap', () => {
  const turn = { ...base, sung: true };
  it('ignores taps before the song, while singing, after a win and while a miss waits for the re-sing', () => {
    expect(judgeTap(base, 'C4')).toBe('ignored');
    expect(judgeTap({ ...turn, singing: 0 }, 'C4')).toBe('ignored');
    expect(judgeTap({ ...turn, won: true }, 'C4')).toBe('ignored');
    expect(judgeTap({ ...turn, wrong: true }, 'C4')).toBe('ignored');
    expect(judgeTap({ ...turn, cue: true }, 'C4')).toBe('ignored');
  });
  it('judges the next expected note', () => {
    expect(judgeTap(turn, 'E4')).toBe('wrong');
    expect(judgeTap(turn, 'C4')).toBe('partial');
    expect(judgeTap({ ...turn, got: 2 }, 'G4')).toBe('complete');
  });
});
