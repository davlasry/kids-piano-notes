import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { whiteKeys } from '../core/notes';
import { Keyboard } from './Keyboard';
import { Staff } from './Staff';

const keys = whiteKeys('C4', 'B4');

describe('Keyboard', () => {
  it('fires onKey on pointerdown with the key centre', () => {
    const onKey = vi.fn();
    render(<Keyboard keys={keys} notation="solfege" onKey={onKey} />);
    const sol = screen.getByRole('button', { name: 'Sol G' });
    sol.getBoundingClientRect = () => ({ left: 100, top: 600, width: 40, height: 200 }) as DOMRect;
    fireEvent.pointerDown(sol, { button: 0 });
    expect(onKey).toHaveBeenCalledWith('G4', { x: 120, y: 700 });
  });

  it('is keyboard accessible (Enter / Space) and ignores repeats', () => {
    const onKey = vi.fn();
    render(<Keyboard keys={keys} notation="solfege" onKey={onKey} />);
    const do_ = screen.getByRole('button', { name: 'Do C' });
    fireEvent.keyDown(do_, { key: 'Enter' });
    fireEvent.keyDown(do_, { key: ' ' });
    fireEvent.keyDown(do_, { key: ' ', repeat: true });
    expect(onKey).toHaveBeenCalledTimes(2);
  });

  it('does nothing when disabled', () => {
    const onKey = vi.fn();
    render(<Keyboard keys={keys} notation="solfege" disabled onKey={onKey} />);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Do C' }), { button: 0 });
    expect(onKey).not.toHaveBeenCalled();
  });

  it('renders labels per notation', () => {
    const { rerender } = render(<Keyboard keys={keys} notation="letters" onKey={() => {}} />);
    expect(screen.getByRole('button', { name: 'Sol G' }).textContent).toBe('G');
    rerender(<Keyboard keys={keys} notation="both" onKey={() => {}} />);
    expect(screen.getByRole('button', { name: 'Sol G' }).textContent).toBe('SolG');
    rerender(<Keyboard keys={keys} notation="hidden" onKey={() => {}} />);
    expect(screen.getByRole('button', { name: 'Sol G' }).textContent).toBe('');
  });

  it('draws 5 black keys for one octave and 6 for C4–D5', () => {
    const { container, rerender } = render(<Keyboard keys={keys} notation="solfege" onKey={() => {}} />);
    const blacks = () => container.querySelectorAll('[aria-hidden="true"] > div').length;
    expect(blacks()).toBe(5);
    rerender(<Keyboard keys={whiteKeys('C4', 'D5')} notation="solfege" onKey={() => {}} />);
    expect(blacks()).toBe(6);
  });
});

describe('Staff', () => {
  it('draws a ledger for middle C and a shared stem for chords', () => {
    const { container, rerender } = render(
      <Staff clef="treble" width={338} height={150} layout="single" notes={[{ pitch: 'C4' }]} ariaLabel="s" />,
    );
    const ledger = [...container.querySelectorAll('line')].find((l) => l.getAttribute('y1') === '120' && l.getAttribute('y2') === '120');
    expect(ledger?.getAttribute('x1')).toBe('176');
    rerender(
      <Staff clef="treble" width={130} height={140} layout="chord" notes={[{ pitch: 'C4' }, { pitch: 'E4' }, { pitch: 'G4' }]} ariaLabel="c" />,
    );
    expect(container.querySelectorAll('ellipse').length).toBe(3);
    const stem = [...container.querySelectorAll('line')].find((l) => l.getAttribute('x1') === '103');
    expect([stem?.getAttribute('y1'), stem?.getAttribute('y2')]).toEqual(['116', '44']);
  });
});
