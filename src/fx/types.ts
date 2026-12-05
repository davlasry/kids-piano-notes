import type { Pitch } from '../core/notes';

/** Every game event from DELIGHT.md's event table. Modes emit these; they never animate or play SFX directly. */
export type GameEvent =
  | 'keyTap' | 'correct' | 'wrong' | 'hint' | 'newPrompt' | 'feed' | 'hop'
  | 'chordComplete' | 'starEarned' | 'sessionEnd' | 'stickerPeel' | 'levelUnlock'
  | 'animalUnlock' | 'lockedTap' | 'characterTap' | 'screenChange' | 'toggle';

export interface FxPayload {
  /** Viewport point (client px) where the visual should originate (spark burst, star start). */
  at?: { x: number; y: number };
  /** Note color for bursts. */
  color?: string;
  /** Pitch tapped / judged — drives note sound and sparkle pitch. */
  pitch?: Pitch;
  /** Viewport point the star flies to. */
  target?: { x: number; y: number };
  /** Progress index for rising ding pitch. */
  step?: number;
  /** Animal for call / feed sounds. */
  animal?: 'lion' | 'parrot' | 'elephant' | 'monkey' | 'frog';
}

export interface Fx {
  emit(event: GameEvent, payload?: FxPayload): void;
}
