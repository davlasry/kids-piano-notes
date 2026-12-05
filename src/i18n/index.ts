import type { NoteId } from '../core/notes';
import { EN, FR, HE, type StringKey } from './strings';

export type Lang = 'he' | 'fr' | 'en';
export const LANGS: readonly Lang[] = ['he', 'fr', 'en'];
export const LANG_FLAG: Record<Lang, string> = { he: '🇮🇱', fr: '🇫🇷', en: '🇬🇧' };
export const LANG_NAME: Record<Lang, string> = { he: 'עברית', fr: 'Français', en: 'English' };
export type { StringKey };

const DICTS: Record<Lang, Record<StringKey, string>> = { he: HE, fr: FR, en: EN };

const SOLFEGE: Record<Lang, Record<NoteId, string>> = {
  he: { C: 'דו', D: 'רה', E: 'מי', F: 'פה', G: 'סול', A: 'לה', B: 'סי' },
  fr: { C: 'Do', D: 'Ré', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' },
  en: { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' },
};

export function isLang(x: unknown): x is Lang {
  return typeof x === 'string' && (LANGS as readonly string[]).includes(x);
}

/** Device language when it's one we speak; Hebrew otherwise (the family's home language). */
export function detectLang(): Lang {
  const nav = typeof navigator === 'undefined' ? '' : (navigator.language ?? '').toLowerCase();
  if (nav.startsWith('fr')) return 'fr';
  if (nav.startsWith('en')) return 'en';
  return 'he';
}

// Module state rather than a hook: plain helpers (noteName, chordName, stickerLabel) need it too,
// and App remounts the screen tree on change so every render sees the new language.
let current: Lang = detectLang();

export function setLang(lang: Lang): void {
  current = lang;
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

export function getLang(): Lang {
  return current;
}

export function t(key: StringKey, vars?: Record<string, string | number>): string {
  const s = DICTS[current][key] ?? EN[key];
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;
}

type PluralBase<K> = K extends `${infer B}.one` ? B : never;

export function tn(key: PluralBase<StringKey>, n: number, vars?: Record<string, string | number>): string {
  return t(`${key}.${n === 1 ? 'one' : 'other'}` as StringKey, { n, ...vars });
}

export function solfegeName(id: NoteId): string {
  return SOLFEGE[current][id];
}
