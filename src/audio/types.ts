import type { Pitch } from '../core/notes';

export type SfxName =
  | 'sparkle' | 'hmm' | 'pop' | 'chomp' | 'hop' | 'splash' | 'ding' | 'peel'
  | 'whoosh' | 'clunk' | 'fanfare' | 'strum' | 'yum'
  | 'call.lion' | 'call.parrot' | 'call.elephant' | 'call.monkey' | 'call.frog';

export type MusicTrack = 'map' | 'games' | 'party';

/** Voice clip ids. Note names: `note.<solfege|letter>.<NoteId>`; phrases: `say.<key>`. */
export type VoiceClip = string;

export interface PlayOpts {
  /** Seconds from now. */
  at?: number;
  /** Seconds. Default ≈1.2 s. */
  duration?: number;
  velocity?: number;
}

export interface SfxOpts {
  at?: number;
  /** For pitched SFX: sparkle is pitched relative to this pitch; ding uses `step` for rising pitch. */
  pitch?: Pitch;
  step?: number;
}

/**
 * The single audio API modes, fx and screens use. Implemented in src/audio/engine.ts.
 * All calls are safe before unlock (no-ops or queued) and never throw.
 */
export interface AudioApi {
  /** Must be called from a user gesture (first tap). Idempotent. */
  unlock(): Promise<void>;
  isUnlocked(): boolean;
  playNote(p: Pitch, opts?: PlayOpts): void;
  playChord(ps: Pitch[], opts?: PlayOpts & { strum?: number }): void;
  /** Plays a melody, calling onNote(i) as each note starts. Returns a cancel fn. */
  playSequence(ps: Pitch[], gapMs: number, onNote?: (i: number) => void): () => void;
  sfx(name: SfxName, opts?: SfxOpts): void;
  voice(clip: VoiceClip): void;
  music(track: MusicTrack | null): void;
  haptic(pattern: number | number[]): void;
  /** Re-reads settings (sfx/music/haptics toggles). */
  applySettings(s: { sound: boolean; music: boolean; haptics: boolean }): void;
}
