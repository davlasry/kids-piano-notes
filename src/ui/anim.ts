import './ui.css';

/** Animation shorthands for ui.css keyframes, with the boards' durations and curves. */
export const uiAnim = {
  pop: 'ui-pop .3s cubic-bezier(.3,1.6,.5,1) both',
  popSlow: 'ui-pop .45s cubic-bezier(.3,1.6,.5,1) both',
  wobble: 'ui-wobble .42s ease both',
  press: 'ui-press .27s cubic-bezier(.2,.8,.3,1) both',
  drop: 'ui-drop .5s cubic-bezier(.3,1.4,.5,1) both',
  dot: 'ui-dot .3s ease .7s both',
  glowbox: 'ui-glowbox 1.2s ease-in-out infinite',
  hint: 'ui-hint 1.2s ease-in-out infinite',
  dashpulse: 'ui-dashpulse 1.6s ease-in-out infinite',
  twinkle: 'ui-twinkle 2.4s ease-in-out infinite',
} as const;

export const PRESS_KEYFRAMES: Keyframe[] = [
  { transform: 'translateY(0)', offset: 0 },
  { transform: 'translateY(6px) scaleY(.97)', offset: 0.35 },
  { transform: 'translateY(0)', offset: 1 },
];
export const PRESS_TIMING: KeyframeAnimationOptions = { duration: 270, easing: 'cubic-bezier(.2,.8,.3,1)' };

export const WOBBLE_KEYFRAMES: Keyframe[] = [
  { transform: 'translateX(0) rotate(0)', offset: 0 },
  { transform: 'translateX(-7px) rotate(-4deg)', offset: 0.15 },
  { transform: 'translateX(6px) rotate(3deg)', offset: 0.3 },
  { transform: 'translateX(-5px) rotate(-2deg)', offset: 0.45 },
  { transform: 'translateX(3px) rotate(1deg)', offset: 0.6 },
  { transform: 'translateX(-1px)', offset: 0.75 },
  { transform: 'translateX(0) rotate(0)', offset: 1 },
];
export const WOBBLE_TIMING: KeyframeAnimationOptions = { duration: 420, easing: 'ease' };

/** '#RRGGBB' → 'rgba(r,g,b,a)'. */
export function rgba(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
