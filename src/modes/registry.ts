import { lazy, type ComponentType } from 'react';
import type { ModeId } from '../core/types';
import type { ModeScreenProps } from './types';

// Each mode is its own chunk so the title + map load fast; all chunks are still precached for offline.
export const modeScreens: Record<ModeId, ComponentType<ModeScreenProps>> = {
  findKey: lazy(() => import('./FindKey/FindKeyScreen').then((m) => ({ default: m.FindKeyScreen }))),
  echo: lazy(() => import('./Echo/EchoScreen').then((m) => ({ default: m.EchoScreen }))),
  clefs: lazy(() => import('./ClefLesson/ClefLessonScreen').then((m) => ({ default: m.ClefLessonScreen }))),
  readStaff: lazy(() => import('./ReadStaff/ReadStaffScreen').then((m) => ({ default: m.ReadStaffScreen }))),
  frogBridge: lazy(() => import('./FrogBridge/FrogBridgeScreen').then((m) => ({ default: m.FrogBridgeScreen }))),
  fruitParade: lazy(() => import('./FruitParade/FruitParadeScreen').then((m) => ({ default: m.FruitParadeScreen }))),
  chordPicnic: lazy(() => import('./ChordPicnic/ChordPicnicScreen').then((m) => ({ default: m.ChordPicnicScreen }))),
};

/** Warm the mode chunks after the first screen shows, so entering a game never waits on the network. */
export function preloadModes(): void {
  void Promise.all([
    import('./FindKey/FindKeyScreen'),
    import('./Echo/EchoScreen'),
    import('./ClefLesson/ClefLessonScreen'),
    import('./ReadStaff/ReadStaffScreen'),
    import('./FrogBridge/FrogBridgeScreen'),
    import('./FruitParade/FruitParadeScreen'),
    import('./ChordPicnic/ChordPicnicScreen'),
  ]).catch(() => {});
}
