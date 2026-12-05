import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNav } from '../../state/nav';
import { useGameStore } from '../../state/store';
import { EchoScreen } from './EchoScreen';

vi.mock('../../audio', () => ({
  audio: {
    isUnlocked: () => false,
    unlock: vi.fn(async () => {}),
    playNote: vi.fn(),
    playChord: vi.fn(),
    playSequence: vi.fn((ps: string[], gap: number, onNote?: (i: number) => void) => {
      const ts = ps.map((_, i) => setTimeout(() => onNote?.(i), i * gap));
      return () => ts.forEach(clearTimeout);
    }),
    sfx: vi.fn(),
    voice: vi.fn(),
    music: vi.fn(),
    haptic: vi.fn(),
    applySettings: vi.fn(),
  },
}));

beforeEach(() => {
  vi.useFakeTimers();
  useGameStore.getState().actions.resetProgress();
  useNav.setState({ route: { name: 'play', mode: 'echo', level: 0 } });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const title = () => screen.getByTestId('echo-title').textContent;

/** Lets the singer finish, reading each note off the slots as it is sung. */
function listenAndRead(len: number): string[] {
  const seen: string[] = [];
  tick(350);
  for (let k = 0; k < len; k++) {
    seen.push(screen.getAllByTestId('echo-slot')[k]!.getAttribute('data-pitch')!);
    tick(650);
  }
  return seen;
}

function tap(pitch: string) {
  fireEvent.pointerDown(document.querySelector(`button[data-pitch="${pitch}"]`)!, { button: 0 });
}

describe('EchoScreen', () => {
  it('plays a full level-0 session and lands on the reward screen', () => {
    render(<EchoScreen level={0} />);
    expect(title()).toBe('Kiki will sing 1 note');
    fireEvent.click(screen.getByRole('button', { name: 'Listen' }));
    for (let round = 0; round < 5; round++) {
      if (round > 0) tick(600);
      expect(title()).toBe('Listen…');
      const seq = listenAndRead(1);
      expect(title()).toBe('Your turn!');
      seq.forEach(tap);
      tick(450);
      expect(title()).toBe('Perfect echo!');
      tick(2650);
    }
    expect(useNav.getState().route.name).toBe('reward');
    expect(useGameStore.getState().progress.levels['echo:0']).toEqual({ stars: 3, plays: 1 });
  });

  it('taps during the lead-in do not count', () => {
    render(<EchoScreen level={0} />);
    fireEvent.click(screen.getByRole('button', { name: 'Listen' }));
    tap('C4');
    expect(title()).toBe('Listen…');
  });

  it('a wrong pad wobbles, then the song plays again', () => {
    render(<EchoScreen level={0} />);
    fireEvent.click(screen.getByRole('button', { name: 'Listen' }));
    const [p] = listenAndRead(1);
    tap(['C4', 'E4', 'G4'].find((x) => x !== p)!);
    expect(title()).toBe('Your turn!');
    tick(1200);
    expect(title()).toBe('Listen…');
  });

  it('later levels use the full keyboard', () => {
    render(<EchoScreen level={2} />);
    expect(screen.getByRole('group', { name: 'Piano keys' })).toBeTruthy();
    expect(screen.getAllByTestId('echo-slot')).toHaveLength(2);
  });
});
