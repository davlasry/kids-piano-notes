import { audio } from '../audio';
import type { FxPayload, GameEvent } from './types';

/** Overlay visuals the FxLayer can draw. Everything else (key dips, wobbles, chomps) is the component's own Motion variant. */
export type AnimKind =
  | 'burst' // 10 sparks at `at` in `color`
  | 'crumbs' // 8 short crumbs at `at`
  | 'starTo' // star flies `at` → `target`
  | 'confetti' // ≤40 paper confetti (reduced: soft glow)
  | 'ring' // one pulse ring at `at`
  | 'splash' // flat water ring at `at`, after the hop lands
  | 'unlock' // burst + double pulse ring at `at`
  | 'hearts' // hearts float up from `at`
  | 'notes'; // ♪ ♫ float up from `at`

export type Haptic = number | number[] | null;

export interface EventSpec {
  anim: AnimKind | null;
  sound: (p: FxPayload) => void;
  haptic: Haptic;
}

const none = () => {};

/** DELIGHT.md event table. Audio `at` offsets are seconds from now. */
export const EVENTS: Record<GameEvent, EventSpec> = {
  keyTap: {
    anim: null,
    sound: (p) => p.pitch && audio.playNote(p.pitch),
    haptic: 8,
  },
  correct: {
    anim: 'burst',
    sound: (p) => {
      if (p.pitch) audio.playNote(p.pitch);
      audio.sfx('sparkle', { pitch: p.pitch, at: 0.12 });
    },
    haptic: 15,
  },
  wrong: {
    anim: null,
    sound: (p) => {
      if (p.pitch) audio.playNote(p.pitch);
      audio.sfx('hmm', { at: 0.25 });
    },
    haptic: null,
  },
  hint: { anim: null, sound: none, haptic: null },
  newPrompt: { anim: null, sound: () => audio.sfx('pop'), haptic: null },
  feed: {
    anim: 'crumbs',
    sound: () => {
      audio.sfx('chomp');
      audio.sfx('yum', { at: 0.3 });
    },
    haptic: 20,
  },
  hop: {
    anim: 'splash',
    sound: () => {
      audio.sfx('hop');
      audio.sfx('splash', { at: 0.4 });
    },
    haptic: 10,
  },
  // Silent: the mode strums the real chord notes (FxPayload has no chord pitches; sfx 'strum' is always major).
  // The picnic scene draws its own per-seat hearts (board), so the layer adds none.
  chordComplete: { anim: null, sound: none, haptic: 20 },
  starEarned: { anim: 'starTo', sound: (p) => audio.sfx('ding', { step: p.step ?? 0 }), haptic: null },
  sessionEnd: {
    anim: 'confetti',
    sound: () => {
      audio.sfx('fanfare');
      [0, 1, 2].forEach((i) => audio.sfx('ding', { step: i * 2, at: 1.3 + i * 0.3 }));
    },
    haptic: [30, 40, 30],
  },
  stickerPeel: {
    anim: 'burst',
    sound: () => {
      audio.sfx('peel');
      audio.sfx('sparkle', { at: 0.3 });
    },
    haptic: 25,
  },
  levelUnlock: {
    anim: 'unlock',
    sound: () => {
      audio.sfx('pop');
      audio.sfx('sparkle', { at: 0.5 });
    },
    haptic: 25,
  },
  animalUnlock: {
    anim: null,
    sound: (p) => {
      audio.sfx(`call.${p.animal ?? 'lion'}`);
      audio.sfx('fanfare', { at: 0.5 });
    },
    haptic: 25,
  },
  lockedTap: { anim: null, sound: () => audio.sfx('clunk'), haptic: null },
  characterTap: { anim: 'notes', sound: (p) => audio.sfx(`call.${p.animal ?? 'parrot'}`), haptic: 8 },
  screenChange: { anim: null, sound: () => audio.sfx('whoosh'), haptic: null },
  toggle: { anim: null, sound: () => audio.sfx('pop'), haptic: null },
};
