import { useGameStore } from '../state/store';
import type { Settings } from '../state/types';

export type FxSettings = Pick<Settings, 'sound' | 'music' | 'haptics' | 'reduceMotion'>;

export function getFxSettings(): FxSettings {
  return useGameStore.getState().settings;
}

export function useFxSettings(): FxSettings {
  return useGameStore((s) => s.settings);
}

/** Dev helper (FxKit page). */
export function setReduceMotionSetting(v: boolean | null): void {
  useGameStore.getState().actions.setSetting('reduceMotion', v);
}
