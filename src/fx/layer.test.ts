import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('canvas-confetti', () => ({ default: { create: () => Object.assign(vi.fn(), { reset: vi.fn() }) } }));

const layer = await import('./layer');

class FakeAnimation {
  onfinish: (() => void) | null = null;
  oncancel: (() => void) | null = null;
  cancel() {
    this.oncancel?.();
  }
  finish() {
    this.onfinish?.();
  }
}

describe('fx layer pool', () => {
  let detach: () => void;
  const anims: FakeAnimation[] = [];

  beforeEach(() => {
    HTMLElement.prototype.animate = function () {
      const a = new FakeAnimation();
      anims.push(a);
      return a as unknown as Animation;
    };
    const root = document.createElement('div');
    document.body.appendChild(root);
    detach = layer.attachLayer(root, document.createElement('canvas'));
  });
  afterEach(() => {
    detach();
    anims.length = 0;
  });

  it('a burst animates 10 pooled nodes that free up when finished', () => {
    layer.burst({ x: 50, y: 50 }, '#2EC4B6');
    expect(layer.activeNodes()).toBe(10);
    anims.forEach((a) => a.finish());
    expect(layer.activeNodes()).toBe(0);
  });

  it('never exceeds the pool size and never creates extra nodes', () => {
    for (let i = 0; i < 6; i++) layer.burst({ x: 50, y: 50 });
    expect(layer.activeNodes()).toBe(layer.POOL_SIZE);
    expect(document.querySelectorAll('body > div > div').length).toBe(layer.POOL_SIZE);
  });

  it('reduced-motion confetti is a single static glow node', () => {
    layer.confetti(true);
    expect(layer.activeNodes()).toBe(1);
  });
});
