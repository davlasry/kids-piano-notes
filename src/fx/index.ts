// Stub replaced by the FX agent. Keep exported names and types.
import type { Fx } from './types';

export const fx: Fx = { emit: () => {} };
export function useFx(): Fx {
  return fx;
}
/** Mount once at app root: renders pooled bursts, star flights, confetti layer. */
export function FxLayer() {
  return null;
}
export type * from './types';
