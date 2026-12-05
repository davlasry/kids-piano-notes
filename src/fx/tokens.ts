import type { Transition, Variants } from 'motion/react';
import { dur, ease } from '../theme/tokens';

export { dur, ease };

type Bezier = [number, number, number, number];

/** Same curves as `ease`, in the array form Motion and WAAPI-free code need. */
export const bezier = {
  snappy: [0.2, 0.8, 0.3, 1] as Bezier,
  bouncy: [0.3, 1.6, 0.5, 1] as Bezier,
  gentle: 'easeInOut' as const,
};

const s = (ms: number) => ms / 1000;

/** Reduced-motion stand-in for every pop/stamp/drop: a 150 ms fade. */
export const fade: Variants = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: 0.15 } },
};

/** kp-pop: scale .3 → 1.18 → .94 → 1, 240 ms bouncy. Use `initial="hidden" animate="shown"`. */
export const pop: Variants = {
  hidden: { scale: 0.3, opacity: 0 },
  shown: {
    scale: [0.3, 1.18, 0.94, 1],
    opacity: [0, 1, 1, 1],
    transition: { duration: s(dur.pop), times: [0, 0.55, 0.75, 1], ease: bezier.bouncy },
  },
};

/** kp-wobble (wrong answer, locked stop): `animate="wobble"` on a key bump. */
export const wobble: Variants = {
  rest: { x: 0, rotate: 0 },
  wobble: {
    x: [0, -9, 8, -6, 4, -2, 0],
    rotate: [0, -5, 4, -3, 2, -1, 0],
    transition: { duration: s(dur.wobble), times: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 1], ease: 'easeInOut' },
  },
};

/** Key/pad press: dips 6 px on 90 ms, back on 180 ms. Pair with `whileTap="down"`. */
export const press: Variants = {
  up: { y: 0, scaleY: 1, transition: { duration: s(dur.pressUp), ease: bezier.snappy } },
  down: { y: 6, scaleY: 0.97, transition: { duration: s(dur.pressDown), ease: bezier.snappy } },
};

/** Drop onto a surface with squash & stretch (0.9×1.15 in the air, 1.25×0.75 on impact). Set transform-origin bottom. */
export const dropIn: Variants = {
  hidden: { y: -70, scaleX: 0.9, scaleY: 1.15, opacity: 0 },
  shown: {
    y: [-70, 0, -6, 0],
    scaleX: [0.9, 1.25, 0.96, 1],
    scaleY: [1.15, 0.75, 1.04, 1],
    opacity: [0, 1, 1, 1],
    transition: { duration: s(dur.hop), times: [0, 0.55, 0.78, 1], ease: 'easeOut' },
  },
};

/** kp-stamp: slams in from 2.6× rotated. For reward stars. */
export const stamp: Variants = {
  hidden: { scale: 2.6, rotate: -25, opacity: 0 },
  shown: {
    scale: [2.6, 0.88, 1],
    rotate: [-25, 5, 0],
    opacity: [0, 1, 1],
    transition: { duration: 0.42, times: [0, 0.55, 1], ease: bezier.bouncy },
  },
};

/** Hop arc in place (kp-squash): squash, stretch in the air, land squash. Set transform-origin bottom. */
export const hopInPlace: Variants = {
  rest: { y: 0, scaleX: 1, scaleY: 1 },
  hop: {
    y: [0, 0, -44, 0, 0],
    scaleX: [1, 1.25, 0.88, 1.18, 1],
    scaleY: [1, 0.75, 1.15, 0.82, 1],
    transition: { duration: s(dur.hop), times: [0, 0.18, 0.5, 0.82, 1], ease: [0.3, 0.7, 0.4, 1] },
  },
};

/**
 * Hop arc from the current spot to (dx, dy) relative px, peaking `height` px above the higher end.
 * Usage: `<motion.div animate={hopArc(80, 0)} />`.
 */
export function hopArc(dx: number, dy: number, height = 60): { x: number[]; y: number[]; scaleX: number[]; scaleY: number[]; transition: Transition } {
  const peak = Math.min(0, dy) - height;
  return {
    x: [0, 0, dx / 2, dx, dx],
    y: [0, 0, peak, dy, dy],
    scaleX: [1, 1.25, 0.9, 1.25, 1],
    scaleY: [1, 0.75, 1.15, 0.75, 1],
    transition: { duration: s(dur.hop), times: [0, 0.15, 0.5, 0.85, 1], ease: 'easeOut' },
  };
}

/** Pick the reduced-motion fade when needed: `variants={motionSafe(pop, reduced)}`. */
export function motionSafe(v: Variants, reduced: boolean): Variants {
  return reduced ? fade : v;
}
