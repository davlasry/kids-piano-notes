import { act, fireEvent, render, screen } from '@testing-library/react';
import { useGameStore } from '../state/store';
import { useNav } from '../state/nav';
import { ParentGate, GATE_HOLD_MS } from './SettingsScreen';
import { StickerBookScreen } from './StickerBookScreen';
import { MapScreen } from './MapScreen';
import { RewardScreen } from './RewardScreen';

beforeEach(() => {
  useGameStore.getState().actions.resetProgress();
});

describe('ParentGate', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('opens only after a full hold', () => {
    const onPass = vi.fn();
    render(<ParentGate onPass={onPass} />);
    const btn = screen.getByRole('button', { name: /Hold for 3 seconds/ });
    fireEvent.pointerDown(btn);
    act(() => void vi.advanceTimersByTime(GATE_HOLD_MS - 500));
    fireEvent.pointerUp(btn);
    act(() => void vi.advanceTimersByTime(GATE_HOLD_MS));
    expect(onPass).not.toHaveBeenCalled();
    fireEvent.pointerDown(btn);
    act(() => void vi.advanceTimersByTime(GATE_HOLD_MS));
    expect(onPass).toHaveBeenCalledOnce();
  });
});

describe('StickerBookScreen', () => {
  it('counts collected stickers and names the next locked mode', () => {
    useGameStore.setState((s) => ({ progress: { ...s.progress, stickers: ['animal-leo', 'note-C'] } }));
    render(<StickerBookScreen />);
    expect(screen.getByTestId('sticker-count').textContent).toBe('2 of 24');
    expect(document.querySelectorAll('[data-sticker="empty"]')).toHaveLength(22);
    expect(screen.getByText(/more stars? to open the/).textContent).toMatch(/2 more stars to open the Parrot echo/);
  });
});

describe('MapScreen', () => {
  it('draws the first page with the current stop and starts it from the CTA', () => {
    render(<MapScreen />);
    expect(screen.getByRole('button', { name: 'Level 1, play now' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /locked$/ })).toHaveLength(9);
    fireEvent.click(screen.getByRole('button', { name: /Play level 1/ }));
    expect(useNav.getState().route).toEqual({ name: 'play', mode: 'findKey', level: 0 });
  });
});

describe('RewardScreen', () => {
  it('shows earned vs open stars', () => {
    render(<RewardScreen result={{ mode: 'findKey', level: 0, stars: 2, sticker: 'animal-leo' }} />);
    expect(screen.getByTestId('reward-stars').querySelectorAll('[data-earned="true"]')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Peel the mystery sticker' })).toBeTruthy();
  });
});
