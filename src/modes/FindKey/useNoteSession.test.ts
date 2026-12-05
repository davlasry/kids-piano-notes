// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NOTE_IDS, type Pitch } from '../../core/notes';
import { useFindKeyRound } from './useFindKeyRound';

const other = (p: Pitch): Pitch => `${NOTE_IDS.find((id) => !p.startsWith(id))!}4` as Pitch;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useFindKeyRound', () => {
  it('plays 5 rounds and reports total misses after the last one', () => {
    const onEnd = vi.fn();
    const { result } = renderHook(() => useFindKeyRound(0, onEnd));
    expect(result.current.total).toBe(5);
    act(() => void result.current.tap(other(result.current.target)));
    expect(result.current.last).toBe('wrong');
    for (let i = 0; i < 5; i++) {
      act(() => void expect(result.current.tap(result.current.target)).toBe('correct'));
      expect(result.current.fed).toBe(i + 1);
      act(() => void vi.advanceTimersByTime(900));
    }
    expect(onEnd).toHaveBeenCalledWith(1);
    expect(result.current.done).toBe(true);
  });

  it('ignores taps while Leo is eating, then moves to a different note', () => {
    const { result } = renderHook(() => useFindKeyRound(0, vi.fn()));
    const first = result.current.target;
    act(() => void result.current.tap(first));
    act(() => void expect(result.current.tap(first)).toBe('ignored'));
    act(() => void vi.advanceTimersByTime(899));
    expect(result.current.target).toBe(first);
    act(() => void vi.advanceTimersByTime(1));
    expect(result.current.target).not.toBe(first);
    expect(result.current.last).toBeNull();
    expect(result.current.promptKey).toBe(1);
  });

  it('glows the right key after two misses and resets the count on the next round', () => {
    const { result } = renderHook(() => useFindKeyRound(0, vi.fn()));
    const t = result.current.target;
    act(() => void result.current.tap(other(t)));
    expect(result.current.hint).toBeNull();
    act(() => void result.current.tap(other(t)));
    expect(result.current.hint).toBe(t);
    act(() => void result.current.tap(t));
    expect(result.current.hint).toBeNull();
    expect(result.current.totalMisses).toBe(2);
    expect(result.current.missesThisRound).toBe(0);
  });

  it('restart clears progress and pending timers', () => {
    const onEnd = vi.fn();
    const { result } = renderHook(() => useFindKeyRound(0, onEnd));
    act(() => void result.current.tap(result.current.target));
    act(() => result.current.restart());
    act(() => void vi.advanceTimersByTime(2000));
    expect(result.current.fed).toBe(0);
    expect(result.current.index).toBe(0);
    expect(onEnd).not.toHaveBeenCalled();
  });
});
