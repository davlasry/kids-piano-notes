import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { levelKey } from '../core/levels';
import { starsForMisses } from '../core/scoring';
import { awardSticker } from '../core/stickers';
import type { ModeId } from '../core/types';
import { defaultGame, emptyProgress, migrate, sanitize, STORE_VERSION, type PersistedGame } from './migrations';
import type { Progress, SessionResult, Settings } from './types';

export interface SessionInput {
  mode: ModeId;
  level: number;
  /** Total misses across the session's rounds. */
  misses: number;
}

export interface GameActions {
  setNotation: (notation: Settings['notation']) => void;
  setSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  recordSession: (session: SessionInput) => SessionResult;
  markUnlockCelebrated: (mode: ModeId) => void;
  resetProgress: () => void;
}

export interface GameState extends PersistedGame {
  actions: GameActions;
}

export const STORE_NAME = 'piano-jungle';

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      ...defaultGame(),
      actions: {
        setNotation: (notation) => set((s) => ({ settings: { ...s.settings, notation } })),
        setSetting: (key, value) => set((s) => ({ settings: { ...s.settings, [key]: value } })),
        recordSession: ({ mode, level, misses }) => {
          const { progress } = get();
          const stars = starsForMisses(misses);
          const key = levelKey(mode, level);
          const prev = progress.levels[key] ?? { stars: 0, plays: 0 };
          const sticker = awardSticker(progress, { mode, level });
          set({
            progress: {
              ...progress,
              levels: { ...progress.levels, [key]: { stars: Math.max(prev.stars, stars), plays: prev.plays + 1 } },
              stickers: sticker ? [...progress.stickers, sticker] : progress.stickers,
            },
          });
          return { mode, level, stars, sticker };
        },
        markUnlockCelebrated: (mode) =>
          set((s) =>
            s.progress.celebratedUnlocks.includes(mode)
              ? s
              : { progress: { ...s.progress, celebratedUnlocks: [...s.progress.celebratedUnlocks, mode] } },
          ),
        resetProgress: () => set({ progress: emptyProgress() }),
      },
    }),
    {
      name: STORE_NAME,
      version: STORE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (s): PersistedGame => ({ settings: s.settings, progress: s.progress }),
      migrate: (persisted, version) => migrate(persisted, version) as unknown as GameState,
      // Same-version data is still repaired, so a hand-edited or truncated save can't crash the app.
      merge: (persisted, current) => ({ ...current, ...sanitize(persisted) }),
    },
  ),
);

export function totalStars(progress: Progress): number {
  return Object.values(progress.levels).reduce((n, l) => n + l.stars, 0);
}

export function stickerCount(progress: Progress): number {
  return progress.stickers.length;
}

export function starsFor(progress: Progress, mode: ModeId, level: number): number {
  return progress.levels[levelKey(mode, level)]?.stars ?? 0;
}
