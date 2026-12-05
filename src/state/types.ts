import type { Notation } from '../core/notes';
import type { Clef, ModeId } from '../core/types';
import type { Lang } from '../i18n';

export interface Settings {
  notation: Exclude<Notation, 'hidden'>;
  sound: boolean;
  music: boolean;
  haptics: boolean;
  /** null = follow OS prefers-reduced-motion. */
  reduceMotion: boolean | null;
  lastClef: Clef;
  lang: Lang;
}

export interface LevelProgress {
  /** Best stars 0–3. */
  stars: number;
  plays: number;
}

export interface Progress {
  /** key = `${ModeId}:${levelIndex}` */
  levels: Record<string, LevelProgress>;
  stickers: string[];
  /** Mode ids the kid has seen the unlock celebration for. */
  celebratedUnlocks: ModeId[];
}

export interface SessionResult {
  mode: ModeId;
  level: number;
  stars: number;
  /** Sticker id awarded this session, if any. */
  sticker: string | null;
}
