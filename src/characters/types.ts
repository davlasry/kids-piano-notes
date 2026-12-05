export type CharacterState = 'idle' | 'look' | 'talk' | 'happy' | 'hmm' | 'eat' | 'celebrate' | 'sleep';
export type AnimalId = 'lion' | 'parrot' | 'elephant' | 'monkey' | 'frog';

export interface CharacterProps {
  state?: CharacterState;
  /** -1 (left) … 1 (right): pupils look toward this. Used with state 'look' or any state. */
  lookX?: number;
  /** -1 (up) … 1 (down). */
  lookY?: number;
  /** Rendered width in px; height follows the art's aspect ratio. */
  size?: number;
  /** Bumped (e.g. Date.now()) to retrigger a one-shot state animation. */
  pulse?: number;
  onClick?: () => void;
  className?: string;
  'aria-label'?: string;
}
