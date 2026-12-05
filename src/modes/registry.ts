import type { ComponentType } from 'react';
import type { ModeId } from '../core/types';
import type { ModeScreenProps } from './types';
import { FindKeyScreen } from './FindKey/FindKeyScreen';
import { EchoScreen } from './Echo/EchoScreen';
import { ClefLessonScreen } from './ClefLesson/ClefLessonScreen';
import { ReadStaffScreen } from './ReadStaff/ReadStaffScreen';
import { FrogBridgeScreen } from './FrogBridge/FrogBridgeScreen';
import { FruitParadeScreen } from './FruitParade/FruitParadeScreen';
import { ChordPicnicScreen } from './ChordPicnic/ChordPicnicScreen';

export const modeScreens: Record<ModeId, ComponentType<ModeScreenProps>> = {
  findKey: FindKeyScreen,
  echo: EchoScreen,
  clefs: ClefLessonScreen,
  readStaff: ReadStaffScreen,
  frogBridge: FrogBridgeScreen,
  fruitParade: FruitParadeScreen,
  chordPicnic: ChordPicnicScreen,
};
