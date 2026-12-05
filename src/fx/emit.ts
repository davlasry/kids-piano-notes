import { audio } from '../audio';
import { useNav } from '../state/nav';
import { EVENTS, type AnimKind } from './events';
import * as layer from './layer';
import { isReducedMotion } from './reducedMotion';
import { getFxSettings } from './settings';
import type { Fx, FxPayload, GameEvent } from './types';

function center(): { x: number; y: number } {
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

function draw(kind: AnimKind, p: FxPayload, reduced: boolean): void {
  if (kind === 'confetti') return layer.confetti(reduced);
  const at = p.at ?? center();
  if (kind === 'starTo') return p.target ? layer.starTo(at, p.target, reduced) : undefined;
  if (kind === 'ring') return layer.ring(at, reduced, { color: p.color });
  if (kind === 'splash') return layer.ring(at, reduced, { w: 70, h: 22, delay: 400 });
  if (kind === 'unlock') {
    layer.ring(at, reduced, { color: '#FF8A3D', w: 64, h: 64 });
    layer.ring(at, reduced, { color: '#FF8A3D', w: 64, h: 64, delay: 300 });
    if (!reduced) layer.burst(at, p.color);
    return;
  }
  if (reduced) return; // remaining kinds are particles
  if (kind === 'burst') return layer.burst(at, p.color);
  if (kind === 'crumbs') return layer.crumbs(at);
  if (kind === 'hearts')
    return layer.floaters(at, [
      { ch: '♥', color: '#FF5A5F', size: 22 },
      { ch: '♥', color: '#FF8A3D', size: 18 },
      { ch: '♥', color: '#9B5DE5', size: 20 },
    ]);
  if (kind === 'notes')
    return layer.floaters(at, [
      { ch: '♪', color: '#FF5A5F', size: 22 },
      { ch: '♫', color: '#4D96FF', size: 18 },
    ]);
}

// A mode's in-screen party (e.g. "Kiki is full!") is followed by the reward screen's; one party per session.
let partyDone = false;
useNav.subscribe((s) => {
  if (s.route.name === 'play') partyDone = false;
});

export const fx: Fx = {
  emit(event: GameEvent, payload: FxPayload = {}) {
    if (event === 'newPrompt') partyDone = false;
    if (event === 'sessionEnd') {
      if (partyDone) return;
      partyDone = true;
    }
    const spec = EVENTS[event];
    if (!audio.isUnlocked()) void audio.unlock().catch(() => {});
    try {
      spec.sound(payload);
    } catch {
      // Audio must never break a tap.
    }
    if (spec.haptic != null && getFxSettings().haptics) audio.haptic(spec.haptic);
    if (spec.anim) draw(spec.anim, payload, isReducedMotion());
  },
};

export function useFx(): Fx {
  return fx;
}
