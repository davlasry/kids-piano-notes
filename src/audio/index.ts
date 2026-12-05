import type { AudioApi } from './types';
import { engine } from './engine';

// Arrow wrappers so callers can pass methods around unbound (e.g. onClick={audio.unlock}).
export const audio: AudioApi = {
  unlock: () => engine.unlock(),
  isUnlocked: () => engine.isUnlocked(),
  playNote: (p, o) => engine.playNote(p, o),
  playChord: (ps, o) => engine.playChord(ps, o),
  playSequence: (ps, gap, onNote) => engine.playSequence(ps, gap, onNote),
  sfx: (n, o) => engine.sfx(n, o),
  voice: (c) => engine.voice(c),
  music: (t) => engine.music(t),
  haptic: (p) => engine.haptic(p),
  applySettings: (s) => engine.applySettings(s),
};
export type * from './types';

/** Call once after first paint (not in a gesture) to move AudioContext creation off the first tap. */
export function prewarmAudio(): void {
  const run = () => engine.prewarm();
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 1500 });
  else setTimeout(run, 300);
}
