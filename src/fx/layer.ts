import confettiLib from 'canvas-confetti';
import { NOTES } from '../core/notes';
import { color as C } from '../theme/tokens';

type Pt = { x: number; y: number };

export const POOL_SIZE = 30;
const SNAPPY = 'cubic-bezier(.2,.8,.3,1)';
const STAR_SVG =
  '<svg width="32" height="32" viewBox="0 0 30 30" aria-hidden="true"><path d="M15 2l3.6 7.6 8.2 1-6 5.7 1.6 8.2L15 20.4 7.6 24.5l1.6-8.2-6-5.7 8.2-1z" fill="#FFC940" stroke="#C78A10" stroke-width="1.5" stroke-linejoin="round"></path></svg>';
const NOTE_COLORS = Object.values(NOTES).map((n) => n.color);

interface Slot {
  el: HTMLDivElement;
  anim: Animation | null;
  startedAt: number;
}

let root: HTMLElement | null = null;
let pool: Slot[] = [];
let confettiFire: confettiLib.CreateTypes | null = null;

export function attachLayer(el: HTMLElement, canvas: HTMLCanvasElement): () => void {
  root = el;
  pool = Array.from({ length: POOL_SIZE }, () => {
    const d = document.createElement('div');
    d.style.cssText = 'position:absolute;left:0;top:0;display:none;will-change:transform,opacity';
    el.appendChild(d);
    return { el: d, anim: null, startedAt: 0 };
  });
  confettiFire = confettiLib.create(canvas, { resize: true, disableForReducedMotion: true });
  return () => {
    confettiFire?.reset();
    pool.forEach((s) => {
      s.anim?.cancel();
      s.el.remove();
    });
    pool = [];
    root = null;
    confettiFire = null;
  };
}

/** Number of pooled nodes currently animating (for tests/dev). */
export function activeNodes(): number {
  return pool.filter((s) => s.anim).length;
}

// Free slot, else steal the oldest so the newest effect always shows and we never exceed POOL_SIZE.
function acquire(): Slot | null {
  if (!pool.length) return null;
  const free = pool.find((s) => !s.anim);
  const slot = free ?? pool.reduce((a, b) => (a.startedAt <= b.startedAt ? a : b));
  slot.anim?.cancel();
  slot.anim = null;
  return slot;
}

function run(slot: Slot, style: string, html: string, frames: Keyframe[], opts: KeyframeAnimationOptions): void {
  const { el } = slot;
  el.style.cssText = `position:absolute;display:block;pointer-events:none;will-change:transform,opacity;${style}`;
  el.innerHTML = html;
  if (typeof el.animate !== 'function') {
    el.style.display = 'none';
    return;
  }
  const a = el.animate(frames, { fill: 'both', ...opts });
  slot.anim = a;
  slot.startedAt = performance.now();
  const done = () => {
    if (slot.anim !== a) return;
    slot.anim = null;
    el.style.display = 'none';
    el.innerHTML = '';
  };
  a.onfinish = done;
  a.oncancel = done;
}

function particles(at: Pt, n: number, colors: string[], size: number, short: boolean, durMs: (i: number) => number): void {
  for (let i = 0; i < n; i++) {
    const slot = acquire();
    if (!slot) return;
    const rot = (i * 360) / n + (i % 2 ? 14 : 0);
    const far = !short && i % 2 === 0;
    const dist = far ? -62 : -40;
    const end = far ? 'scale(1) rotate(160deg)' : 'scale(.8) rotate(-120deg)';
    const r = i % 3 === 0 ? '2px' : '50%';
    run(
      slot,
      `left:${at.x - size / 2}px;top:${at.y - size / 2}px;width:${size}px;height:${size}px;border-radius:${r};background:${colors[i % colors.length]}`,
      '',
      [
        { transform: `rotate(${rot}deg) translateY(0) scale(.4) rotate(0)`, opacity: 1 },
        { opacity: 1, offset: 0.7 },
        { transform: `rotate(${rot}deg) translateY(${dist}px) ${end}`, opacity: 0 },
      ],
      { duration: durMs(i), easing: SNAPPY },
    );
  }
}

/** 10 mixed-shape sparks (JStaff): note color + yellow, orange, cream. */
export function burst(at: Pt, color: string = C.cta): void {
  particles(at, 10, [color, '#FFD23F', '#FF8A3D', '#FFFDF6'], 10, false, (i) => 500 + (i % 5) * 30);
}

/** 8 short crumbs (FXKit feed card). */
export function crumbs(at: Pt): void {
  particles(at, 8, ['#C79A6B', '#FFB547', '#7A2E1A'], 8, true, () => 650);
}

/** Star flies from `from` to `to` (kp-tostar curve), 700 ms. */
export function starTo(from: Pt, to: Pt, reduced: boolean): void {
  const slot = acquire();
  if (!slot) return;
  if (reduced) {
    run(slot, `left:${to.x - 16}px;top:${to.y - 16}px;width:32px;height:32px`, STAR_SVG,
      [{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: 400, easing: 'ease' });
    return;
  }
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  run(
    slot,
    `left:${from.x - 16}px;top:${from.y - 16}px;width:32px;height:32px`,
    STAR_SVG,
    [
      { transform: 'translate(0,0) scale(.3) rotate(0)', opacity: 1 },
      { transform: 'translate(0,-20px) scale(1.4) rotate(30deg)', opacity: 1, offset: 0.3 },
      { opacity: 1, offset: 0.95 },
      { transform: `translate(${dx}px,${dy}px) scale(.4) rotate(360deg)`, opacity: 0 },
    ],
    { duration: 700, easing: 'cubic-bezier(.4,0,.3,1)' },
  );
}

export interface RingOpts {
  w?: number;
  h?: number;
  color?: string;
  delay?: number;
}

/** Pulse ring (kp-ring): scale .6 → 2.1 while fading. */
export function ring(at: Pt, reduced: boolean, { w = 56, h = 56, color = '#FFFDF6', delay = 0 }: RingOpts = {}): void {
  const slot = acquire();
  if (!slot) return;
  const style = `left:${at.x - w / 2}px;top:${at.y - h / 2}px;width:${w}px;height:${h}px;border-radius:50%;border:3px solid ${color};box-sizing:border-box`;
  if (reduced) {
    run(slot, style, '', [{ opacity: 0 }, { opacity: 0.8, offset: 0.3 }, { opacity: 0 }], { duration: 450, delay, easing: 'ease' });
    return;
  }
  run(slot, style, '', [
    { transform: 'scale(.6)', opacity: 0.8 },
    { transform: 'scale(2.1)', opacity: 0 },
  ], { duration: 600, delay, easing: 'ease-out' });
}

/** Symbols float up and fade (kp-float): music notes from a singing mouth, hearts over a picnic. */
export function floaters(at: Pt, glyphs: { ch: string; color: string; size: number }[]): void {
  glyphs.forEach((g, i) => {
    const slot = acquire();
    if (!slot) return;
    const dx = i * 18 - ((glyphs.length - 1) * 18) / 2;
    run(
      slot,
      `left:${at.x + dx - g.size / 2}px;top:${at.y - g.size}px;font:900 ${g.size}px/1 'Nunito',system-ui,sans-serif;color:${g.color}`,
      g.ch,
      [
        { transform: 'translateY(0) rotate(-8deg)', opacity: 0 },
        { opacity: 1, offset: 0.15 },
        { transform: 'translateY(-60px) rotate(14deg)', opacity: 0 },
      ],
      { duration: 1000 + i * 100, delay: i * 150, easing: 'ease-out' },
    );
  });
}

/** Session-end party: ≤40 paper confetti falling from the top. Reduced motion → static soft glow. */
export function confetti(reduced: boolean): void {
  if (reduced || !confettiFire) {
    glow();
    return;
  }
  const base = { colors: NOTE_COLORS, shapes: ['square'] as confettiLib.Shape[], ticks: 200, gravity: 1, scalar: 1.4, disableForReducedMotion: true };
  void confettiFire({ ...base, particleCount: 20, angle: 300, spread: 70, startVelocity: 32, origin: { x: 0.1, y: -0.05 } });
  void confettiFire({ ...base, particleCount: 18, angle: 240, spread: 70, startVelocity: 32, origin: { x: 0.9, y: -0.05 } });
}

export function glow(): void {
  const slot = acquire();
  if (!slot || !root) return;
  run(
    slot,
    'left:0;top:0;width:100%;height:100%;background:radial-gradient(circle at 50% 42%, rgba(255,201,64,.45), rgba(255,201,64,0) 62%)',
    '',
    [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }],
    { duration: 1600, easing: 'ease' },
  );
}
