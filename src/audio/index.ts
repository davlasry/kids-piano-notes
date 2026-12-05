// Stub replaced by the Audio agent. Keep the exported name and type.
import type { AudioApi } from './types';

export const audio: AudioApi = {
  unlock: async () => {},
  isUnlocked: () => false,
  playNote: () => {},
  playChord: () => {},
  playSequence: () => () => {},
  sfx: () => {},
  voice: () => {},
  music: () => {},
  haptic: () => {},
  applySettings: () => {},
};
export type * from './types';
