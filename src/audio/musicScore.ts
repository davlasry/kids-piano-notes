import type { MusicTrack } from './types';

export const MUSIC_BPM = 90;
/** 24 bars of 4/4 at 90 BPM = 64 s per loop. */
export const LOOP_BARS = 24;

export type MusicInstrument = 'mallet' | 'bass' | 'shaker';

export interface MusicEvent {
  /** Position in sixteenths from loop start. */
  at: number;
  /** Midi note (ignored for shaker). */
  m: number;
  /** Length in sixteenths. */
  len: number;
  vel: number;
  inst: MusicInstrument;
}

// Progression stays inside C major pentatonic: C, Am, Dsus, G(sus) — two bars each.
const CHORDS: { root: number; tones: number[] }[] = [
  { root: 48, tones: [60, 64, 67, 72] },
  { root: 45, tones: [57, 60, 64, 69] },
  { root: 50, tones: [62, 67, 69, 74] },
  { root: 43, tones: [55, 62, 67, 69] },
];
const MELODY = [67, 69, 72, 74, 76, 79, 81]; // G4 A4 C5 D5 E5 G5 A5

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STYLE: Record<MusicTrack, { seed: number; arp: number[]; shaker: number[]; bass: number[]; melodyChance: number; vel: number }> = {
  // Arp / shaker / bass positions are sixteenths within a bar.
  map: { seed: 11, arp: [0, 4, 8, 12], shaker: [2, 6, 10, 14], bass: [0, 8], melodyChance: 0.35, vel: 0.5 },
  games: { seed: 23, arp: [0, 6, 8], shaker: [4, 12], bass: [0], melodyChance: 0.12, vel: 0.38 },
  party: { seed: 37, arp: [0, 2, 4, 6, 8, 10, 12, 14], shaker: [2, 4, 6, 10, 12, 14], bass: [0, 6, 8, 12], melodyChance: 0.5, vel: 0.55 },
};

/** Deterministic score for a track: same notes every loop so it is seamless and testable. */
export function buildScore(track: MusicTrack): MusicEvent[] {
  const st = STYLE[track];
  const rnd = mulberry32(st.seed);
  const events: MusicEvent[] = [];
  // Phrase plan A A' B A'' (6 bars each) so the loop breathes instead of repeating every 8 bars.
  const sectionOf = (bar: number) => Math.floor(bar / 6);
  let mel = 2;
  for (let bar = 0; bar < LOOP_BARS; bar++) {
    const chord = CHORDS[Math.floor(bar / 2) % CHORDS.length]!;
    const base = bar * 16;
    const section = sectionOf(bar);
    const lift = section === 2 ? 12 : 0;
    st.arp.forEach((pos, i) => {
      const tone = chord.tones[(i + (section === 1 ? 1 : 0)) % chord.tones.length]!;
      events.push({ at: base + pos, m: tone, len: 2, vel: st.vel * (pos % 8 === 0 ? 1 : 0.75), inst: 'mallet' });
    });
    st.bass.forEach((pos) => events.push({ at: base + pos, m: chord.root, len: pos === 0 ? 6 : 3, vel: 0.6, inst: 'bass' }));
    st.shaker.forEach((pos) => events.push({ at: base + pos, m: 0, len: 1, vel: pos % 4 === 2 ? 0.5 : 0.3, inst: 'shaker' }));
    for (const pos of [0, 4, 8, 12]) {
      if (rnd() >= st.melodyChance) continue;
      mel = Math.max(0, Math.min(MELODY.length - 1, mel + Math.round(rnd() * 4 - 2)));
      events.push({ at: base + pos + 1, m: MELODY[mel]! + lift - (lift && mel > 4 ? 12 : 0), len: 3, vel: st.vel * 0.9, inst: 'mallet' });
    }
  }
  return events.sort((a, b) => a.at - b.at);
}

/** Tone.js "bars:quarters:sixteenths" time. */
export function toBBS(sixteenths: number): string {
  const bar = Math.floor(sixteenths / 16);
  const q = Math.floor((sixteenths % 16) / 4);
  return `${bar}:${q}:${sixteenths % 4}`;
}
