import type { Notation, Pitch } from '../core/notes';
import type { Clef } from '../core/types';

export interface KeyboardProps {
  /** White keys shown, left → right. Black keys are decorative (drawn between where the design draws them). */
  keys: Pitch[];
  notation: Notation;
  /** Show the colored dot (true for every level except fully hidden). */
  showDots?: boolean;
  /** Second label row under the main label (e.g. letters under solfège), per the Feed Kiki board. */
  subNotation?: Notation;
  /** Pitches lit in their note color (e.g. Kiki singing, chord seats). */
  lit?: Pitch[];
  /** Pitch whose bottom glows (hint after 2 misses). */
  hint?: Pitch | null;
  /** Pitch currently wobbling (wrong). Bump `wobbleKey` to retrigger. */
  wobble?: Pitch | null;
  wobbleKey?: number;
  disabled?: boolean;
  height?: number;
  /** Called on pointerdown with the key's center point in client px. */
  onKey: (p: Pitch, at: { x: number; y: number }) => void;
}

export interface StaffNote {
  pitch: Pitch;
  /** Fill color; default ink (unfilled head). */
  fill?: string;
  /** Glow box behind (current note in a melody). */
  highlight?: boolean;
  /** CSS animation shorthand applied to the note group (drop-in, pop). */
  animation?: string;
}

export interface StaffProps {
  clef: Clef;
  width: number;
  height: number;
  /** Single note, a chord stack (same x), or a sequence (spread along x). */
  notes: StaffNote[];
  layout: 'single' | 'chord' | 'sequence';
  /** Optional: highlight band on a line (clef lesson). */
  bandPitch?: Pitch;
  bandColor?: string;
  ariaLabel: string;
}
