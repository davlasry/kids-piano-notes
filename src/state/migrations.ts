import type { ModeId } from '../core/types';
import { detectLang, isLang } from '../i18n';
import type { LevelProgress, Progress, Settings } from './types';

export const STORE_VERSION = 1;

export interface PersistedGame {
  settings: Settings;
  progress: Progress;
}

export const DEFAULT_SETTINGS: Settings = {
  notation: 'solfege',
  sound: true,
  music: true,
  haptics: true,
  reduceMotion: null,
  lastClef: 'treble',
  lang: detectLang(),
};

export function emptyProgress(): Progress {
  return { levels: {}, stickers: [], celebratedUnlocks: [] };
}

export function defaultGame(): PersistedGame {
  return { settings: { ...DEFAULT_SETTINGS }, progress: emptyProgress() };
}

const MODE_IDS: readonly ModeId[] = ['findKey', 'echo', 'clefs', 'readStaff', 'frogBridge', 'fruitParade', 'chordPicnic'];

type Loose = Record<string, unknown>;
const isObj = (x: unknown): x is Loose => typeof x === 'object' && x !== null && !Array.isArray(x);

function sanitizeSettings(raw: unknown): Settings {
  const s = isObj(raw) ? raw : {};
  const d = DEFAULT_SETTINGS;
  const bool = (k: 'sound' | 'music' | 'haptics') => (typeof s[k] === 'boolean' ? (s[k] as boolean) : d[k]);
  return {
    notation: s.notation === 'solfege' || s.notation === 'letters' || s.notation === 'both' ? s.notation : d.notation,
    sound: bool('sound'),
    music: bool('music'),
    haptics: bool('haptics'),
    reduceMotion: typeof s.reduceMotion === 'boolean' ? s.reduceMotion : null,
    lastClef: s.lastClef === 'bass' ? 'bass' : 'treble',
    lang: isLang(s.lang) ? s.lang : d.lang,
  };
}

function sanitizeProgress(raw: unknown): Progress {
  const p = isObj(raw) ? raw : {};
  const levels: Record<string, LevelProgress> = {};
  if (isObj(p.levels)) {
    for (const [k, v] of Object.entries(p.levels)) {
      if (!isObj(v)) continue;
      const stars = Math.min(3, Math.max(0, Math.floor(Number(v.stars) || 0)));
      const plays = Math.max(0, Math.floor(Number(v.plays) || 0));
      levels[k] = { stars, plays };
    }
  }
  const strings = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter((y): y is string => typeof y === 'string'))] : []);
  return {
    levels,
    stickers: strings(p.stickers),
    celebratedUnlocks: strings(p.celebratedUnlocks).filter((m): m is ModeId => (MODE_IDS as readonly string[]).includes(m)),
  };
}

/** Repairs any persisted shape into a valid current-version state (missing fields → defaults). */
export function sanitize(raw: unknown): PersistedGame {
  const r = isObj(raw) ? raw : {};
  return { settings: sanitizeSettings(r.settings), progress: sanitizeProgress(r.progress) };
}

/**
 * migrations[v] upgrades a state saved at version v-1 to version v.
 * v1 is the first shipped schema; anything older/unversioned is treated as untrusted and sanitized.
 */
export const migrations: Record<number, (state: unknown) => unknown> = {
  1: (state) => sanitize(state),
};

export function migrate(persisted: unknown, fromVersion: number): PersistedGame {
  let state = persisted;
  for (let v = Math.max(0, fromVersion) + 1; v <= STORE_VERSION; v++) {
    const step = migrations[v];
    if (step) state = step(state);
  }
  return sanitize(state);
}
