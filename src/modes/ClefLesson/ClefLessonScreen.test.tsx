import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { audio } from '../../audio';
import { useNav } from '../../state/nav';
import { useGameStore } from '../../state/store';
import { ClefLessonScreen } from './ClefLessonScreen';

vi.mock('../../audio', () => ({
  audio: {
    isUnlocked: () => false,
    unlock: vi.fn(async () => {}),
    playNote: vi.fn(),
    playChord: vi.fn(),
    playSequence: vi.fn(() => () => {}),
    sfx: vi.fn(),
    voice: vi.fn(),
    music: vi.fn(),
    haptic: vi.fn(),
    applySettings: vi.fn(),
  },
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(audio.playNote).mockClear();
  useGameStore.getState().actions.resetProgress();
  useNav.setState({ route: { name: 'play', mode: 'clefs', level: 0 } });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const card = (i: number) => screen.getByTestId(`clef-card-${i}`);

describe('ClefLessonScreen', () => {
  it('presents Sol, Fa, then middle Do; each tap meets its card; the CTA then leads to the reward', () => {
    render(<ClefLessonScreen level={0} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try it with Kiki' }));
    expect(useNav.getState().route.name).toBe('play');

    tick(1900);
    const pitches = ['G4', 'F3', 'C4'];
    pitches.forEach((p, i) => {
      expect(audio.playNote).toHaveBeenLastCalledWith(p);
      expect(card(i).getAttribute('data-active')).toBe('true');
      fireEvent.click(card(i));
      expect(card(i).getAttribute('data-met')).toBe('true');
      tick(1100);
    });
    expect(screen.getAllByTestId('clef-met')).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Try it with Kiki' }));
    expect(useNav.getState().route.name).toBe('reward');
    expect(useGameStore.getState().progress.levels['clefs:0']).toEqual({ stars: 3, plays: 1 });
  });

  it('tapping a card that is not up yet only plays its note', () => {
    render(<ClefLessonScreen level={0} />);
    tick(1900);
    fireEvent.click(card(2));
    expect(card(2).getAttribute('data-met')).toBeNull();
    expect(card(0).getAttribute('data-active')).toBe('true');
  });
});
