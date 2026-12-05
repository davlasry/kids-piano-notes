import { render, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Character } from './Character';
import { AnimalAvatar } from './AnimalAvatar';
import { ANIMAL_IDS, ANIMALS } from './animals';
import { Ants, Butterfly, Dragonfly, Firefly, KikiFlying, LilyPad } from './critters';
import type { CharacterState } from './types';

const STATES: CharacterState[] = ['idle', 'look', 'talk', 'happy', 'hmm', 'eat', 'celebrate', 'sleep'];

afterEach(cleanup);

describe('Character', () => {
  for (const animal of ANIMAL_IDS) {
    for (const state of STATES) {
      it(`renders ${animal} in ${state}`, () => {
        const { getByRole } = render(<Character animal={animal} state={state} lookX={0.5} />);
        const el = getByRole('img', { name: ANIMALS[animal].fullName });
        expect(el.getAttribute('data-state')).toBe(state);
        expect(el.querySelector('svg')).not.toBeNull();
      });
    }
  }

  it('sizes from the art aspect ratio', () => {
    const { getByRole } = render(<Character animal="parrot" size={220} />);
    const el = getByRole('img');
    expect(el.style.width).toBe('220px');
    expect(el.style.height).toBe('240px');
  });

  it('marks infinite loops amb (celebrate body, breathe)', () => {
    const { container } = render(<Character animal="frog" state="celebrate" />);
    expect(container.querySelector('.ch-a-victory')?.classList.contains('amb')).toBe(true);
    expect(container.querySelector('.ch-breathe')?.classList.contains('amb')).toBe(true);
  });

  it('remounts the action layer when pulse changes so one-shots replay', () => {
    const { container, rerender } = render(<Character animal="parrot" state="happy" pulse={1} />);
    const first = container.querySelector('.ch-act');
    rerender(<Character animal="parrot" state="happy" pulse={2} />);
    expect(container.querySelector('.ch-act')).not.toBe(first);
  });

  it('uses the hinged beak only while talking or eating', () => {
    const { container, rerender } = render(<Character animal="parrot" state="idle" />);
    expect(container.querySelector('.ch-jaw')).toBeNull();
    rerender(<Character animal="parrot" state="talk" />);
    expect(container.querySelector('.ch-jaw')).not.toBeNull();
  });

  it('pupils translate toward lookX', () => {
    const { container } = render(<Character animal="parrot" lookX={-1} />);
    expect((container.querySelector('.ch-look') as HTMLElement).style.transform).toBe('translate(-4.00px, 0.00px)');
  });

  it('becomes a button when clickable', () => {
    const onClick = vi.fn();
    const { getByRole } = render(<Character animal="lion" onClick={onClick} />);
    fireEvent.click(getByRole('button', { name: 'Leo the lion' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('AnimalAvatar', () => {
  it('boings and calls back on tap', () => {
    const onClick = vi.fn();
    const { getByRole } = render(<AnimalAvatar animal="elephant" size={40} onClick={onClick} />);
    const btn = getByRole('button', { name: 'Ella the elephant' });
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledOnce();
    expect((btn.firstElementChild as HTMLElement).style.animation).toContain('ch-boing');
  });

  it('uses board eye sizes', () => {
    const { container } = render(<AnimalAvatar animal="lion" size={60} />);
    const dot = container.querySelector('[role=img] > div > div') as HTMLElement;
    expect(dot.style.width).toBe('10px');
  });
});

describe('critters', () => {
  it('render as decorative amb elements', () => {
    const { container } = render(
      <div>
        <Butterfly /><Firefly /><Dragonfly /><Ants /><LilyPad /><KikiFlying />
      </div>,
    );
    const roots = Array.from(container.firstElementChild!.children);
    expect(roots).toHaveLength(6);
    for (const r of roots) {
      expect(r.getAttribute('aria-hidden')).toBe('true');
      expect(r.classList.contains('amb')).toBe(true);
    }
  });
});
