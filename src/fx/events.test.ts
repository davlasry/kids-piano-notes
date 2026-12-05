import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameEvent } from './types';

const audioMock = vi.hoisted(() => ({
  unlock: vi.fn(async () => {}),
  isUnlocked: vi.fn(() => true),
  playNote: vi.fn(),
  playChord: vi.fn(),
  playSequence: vi.fn(() => () => {}),
  sfx: vi.fn(),
  voice: vi.fn(),
  music: vi.fn(),
  haptic: vi.fn(),
  applySettings: vi.fn(),
}));
vi.mock('../audio', () => ({ audio: audioMock }));

const { EVENTS } = await import('./events');
const { fx } = await import('./emit');

// DELIGHT.md event table, Haptic column. `satisfies Record<GameEvent, …>` makes a missing/extra event a type error too.
const HAPTICS = {
  keyTap: 8,
  correct: 15,
  wrong: null,
  hint: null,
  newPrompt: null,
  feed: 20,
  hop: 10,
  chordComplete: 20,
  starEarned: null,
  sessionEnd: [30, 40, 30],
  stickerPeel: 25,
  levelUnlock: 25,
  animalUnlock: 25,
  lockedTap: null,
  characterTap: 8,
  screenChange: null,
  toggle: null,
} satisfies Record<GameEvent, number | number[] | null>;

const ALL = Object.keys(HAPTICS) as GameEvent[];

describe('fx event table', () => {
  it('has an entry for every GameEvent and nothing else', () => {
    expect(Object.keys(EVENTS).sort()).toEqual([...ALL].sort());
  });

  it.each(ALL)('%s haptic matches DELIGHT', (e) => {
    expect(EVENTS[e].haptic).toEqual(HAPTICS[e]);
  });
});

describe('fx.emit', () => {
  beforeEach(() => vi.clearAllMocks());

  it('correct plays the note then the sparkle 120 ms later, buzzes 15 ms', () => {
    fx.emit('correct', { pitch: 'G4', color: '#2EC4B6', at: { x: 10, y: 10 } });
    expect(audioMock.playNote).toHaveBeenCalledWith('G4');
    expect(audioMock.sfx).toHaveBeenCalledWith('sparkle', { pitch: 'G4', at: 0.12 });
    expect(audioMock.haptic).toHaveBeenCalledWith(15);
  });

  it('wrong plays the pressed note then hmm, never buzzes', () => {
    fx.emit('wrong', { pitch: 'E4' });
    expect(audioMock.playNote).toHaveBeenCalledWith('E4');
    expect(audioMock.sfx).toHaveBeenCalledWith('hmm', { at: 0.25 });
    expect(audioMock.haptic).not.toHaveBeenCalled();
  });

  it('keyTap plays the tapped pitch with an 8 ms buzz', () => {
    fx.emit('keyTap', { pitch: 'C4' });
    expect(audioMock.playNote).toHaveBeenCalledWith('C4');
    expect(audioMock.haptic).toHaveBeenCalledWith(8);
  });

  it('starEarned dings at the progress step', () => {
    fx.emit('starEarned', { step: 3, at: { x: 0, y: 0 }, target: { x: 50, y: 50 } });
    expect(audioMock.sfx).toHaveBeenCalledWith('ding', { step: 3 });
  });

  it('sessionEnd plays fanfare + 3 rising dings and the party buzz', () => {
    fx.emit('sessionEnd');
    expect(audioMock.sfx).toHaveBeenCalledWith('fanfare');
    const steps = audioMock.sfx.mock.calls.filter((c) => c[0] === 'ding').map((c) => (c[1] as { step: number }).step);
    expect(steps).toHaveLength(3);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(audioMock.haptic).toHaveBeenCalledWith([30, 40, 30]);
  });

  it('never throws, even without an FxLayer mounted', () => {
    for (const e of ALL) expect(() => fx.emit(e, { at: { x: 1, y: 1 }, target: { x: 2, y: 2 } })).not.toThrow();
  });
});
