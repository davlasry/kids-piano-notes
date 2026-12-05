import { midi, type Pitch } from '../core/notes';
import type { SfxName, SfxOpts } from './types';

/** Primitive voices the board scripts build every sound from (FXKit/JStaff `tone`, `noise`, `piano`). */
export interface SynthKit {
  tone(f: number, at: number, dur: number, type: OscillatorType, vol: number, f2?: number): void;
  noise(at: number, dur: number, freq: number, vol: number): void;
  piano(m: number, at: number, len?: number, vol?: number): void;
}

export const hzOf = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

/** C major pentatonic pitch classes. */
export const PENTATONIC = [0, 2, 4, 7, 9] as const;
const TRIAD = [0, 4, 7] as const;

function nextInSet(m: number, set: readonly number[]): number {
  let n = m + 1;
  while (!set.includes(((n % 12) + 12) % 12)) n++;
  return n;
}

/** Five rising glass notes; starts one octave above `pitch` and climbs C-major triad tones (board default C6 E6 G6 C7 E7). */
export function sparkleMidis(pitch?: Pitch): number[] {
  const start = pitch ? midi(pitch) + 12 : 84;
  const out = [start];
  while (out.length < 5) out.push(nextInSet(out[out.length - 1]!, TRIAD));
  return out;
}

/** Ding climbs the pentatonic from C6 per progress step (step 0,1,2 = C6, D6, E6 like JStaff's 84 + n·2). */
export function dingMidi(step = 0): number {
  let m = 84;
  for (let i = 0; i < Math.max(0, Math.floor(step)); i++) m = nextInSet(m, PENTATONIC);
  return m;
}

/** Noise lengths the recipes use; buffers for these are pre-built on unlock. */
export const NOISE_DURATIONS = [0.08, 0.35, 0.4, 0.45] as const;

/** Board synth recipes, ported literally (FXKit sfx(), JMap calls/locked tap, JReward peel, JPicnic strum). */
export function playSfx(kit: SynthKit, name: SfxName, opts: SfxOpts = {}): void {
  const at = opts.at ?? 0;
  const tone: SynthKit['tone'] = (f, t, dur, type, vol, f2) => kit.tone(f, at + t, dur, type, vol, f2);
  const noise: SynthKit['noise'] = (t, dur, freq, vol) => kit.noise(at + t, dur, freq, vol);
  switch (name) {
    case 'sparkle':
      sparkleMidis(opts.pitch).forEach((m, i) => tone(hzOf(m), i * 0.06, 0.3, 'sine', 0.08));
      return;
    case 'hmm':
      tone(392, 0, 0.2, 'sine', 0.12, 370);
      tone(330, 0.17, 0.32, 'sine', 0.12, 300);
      return;
    case 'pop':
      tone(520, 0, 0.12, 'sine', 0.18, 1100);
      return;
    case 'chomp':
      noise(0, 0.08, 900, 0.5);
      noise(0.14, 0.08, 700, 0.5);
      return;
    case 'hop':
      tone(260, 0, 0.24, 'sine', 0.16, 640);
      return;
    case 'splash':
      noise(0, 0.4, 1800, 0.25);
      return;
    case 'ding': {
      const m = dingMidi(opts.step);
      tone(hzOf(m), 0, 0.7, 'sine', 0.14);
      tone(hzOf(m + 12), 0, 0.4, 'sine', 0.04);
      return;
    }
    case 'peel':
      noise(0, 0.35, 2400, 0.25);
      return;
    case 'whoosh':
      noise(0, 0.45, 500, 0.3);
      return;
    case 'clunk':
      tone(300, 0, 0.12, 'square', 0.04, 220);
      tone(260, 0.1, 0.16, 'sine', 0.08, 200);
      return;
    case 'fanfare':
      [72, 76, 79, 84].forEach((m, i) => kit.piano(m, at + i * 0.11));
      [76, 79, 84].forEach((m) => kit.piano(m + 12, at + 0.5));
      return;
    case 'strum': {
      const root = opts.pitch ? midi(opts.pitch) : 60;
      [root, root + 4, root + 7].forEach((m, k) => kit.piano(m, at + k * 0.05, 2.2, 0.18));
      return;
    }
    case 'yum':
      // Not on the boards: a happy "mm-hm" up the pentatonic (G4→C5, C5→E5) in the hmm's voice.
      tone(392, 0, 0.16, 'sine', 0.12, 523);
      tone(523, 0.15, 0.26, 'sine', 0.12, 659);
      return;
    case 'call.lion':
      tone(180, 0, 0.35, 'sawtooth', 0.05, 120);
      tone(90, 0, 0.4, 'sine', 0.15, 70);
      return;
    case 'call.parrot':
      tone(1300, 0, 0.09, 'sine', 0.1, 1900);
      tone(1500, 0.12, 0.1, 'sine', 0.1, 2200);
      return;
    case 'call.elephant':
      tone(220, 0, 0.5, 'triangle', 0.15, 520);
      return;
    case 'call.monkey':
      [0, 0.12, 0.24].forEach((t, k) => tone(600 + k * 150, t, 0.1, 'square', 0.04, 900 + k * 150));
      return;
    case 'call.frog':
      // Not on the boards: two throaty "rib-bit" croaks in the lion/clunk palette.
      tone(196, 0, 0.09, 'square', 0.05, 150);
      tone(262, 0.13, 0.12, 'square', 0.05, 175);
      return;
  }
}
