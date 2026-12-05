import { diatonicIndex, type Pitch } from '../core/notes';
import type { Clef } from '../core/types';

export const LINE_GAP = 16;
const STEP = LINE_GAP / 2;
/** Diatonic index of each clef's bottom line: treble E4, bass G2. */
const BOTTOM_LINE: Record<Clef, number> = { treble: 4 * 7 + 2, bass: 2 * 7 + 4 };

export interface StaffGeometry {
  /** y of the top staff line; the bottom line is topLine + 64. */
  topLine: number;
  /** Horizontal inset of the staff lines from each svg edge. */
  lineInset: number;
  trebleClef: { x: number; size: number };
  bassClef: { x: number; size: number };
  rx: number;
  ry: number;
  /** Stem offset from the head centre and length; null = no stems (JRain). */
  stem: { dx: number; len: number } | null;
  ledgerHalf: number;
  /** x of a single note / chord. */
  noteX: number;
  /** Sequence: first note x and spacing. */
  seqX0: number;
  seqDx: number;
}

/** Literal geometry per board. */
export const STAFF_PRESETS = {
  /** JStaff (Feed Kiki): 338×150. */
  kiki: {
    topLine: 40, lineInset: 6, trebleClef: { x: 10, size: 86 }, bassClef: { x: 14, size: 70 },
    rx: 13, ry: 9.5, stem: { dx: 12, len: 48 }, ledgerHalf: 20, noteX: 196, seqX0: 110, seqDx: 50,
  },
  /** JBridge (Frog bridge): 338×140. */
  bridge: {
    topLine: 36, lineInset: 6, trebleClef: { x: 10, size: 86 }, bassClef: { x: 14, size: 70 },
    rx: 11, ry: 8.5, stem: { dx: 11, len: 44 }, ledgerHalf: 18, noteX: 196, seqX0: 110, seqDx: 50,
  },
  /** JPicnic (Chord picnic) mini staff: 130×140. */
  picnic: {
    topLine: 36, lineInset: 4, trebleClef: { x: 6, size: 80 }, bassClef: { x: 8, size: 66 },
    rx: 11, ry: 8.5, stem: { dx: 11, len: 40 }, ledgerHalf: 16, noteX: 92, seqX0: 70, seqDx: 30,
  },
  /** JRain (Fruit parade): 358×250, stemless heads. */
  rain: {
    topLine: 80, lineInset: 0, trebleClef: { x: 4, size: 86 }, bassClef: { x: 8, size: 70 },
    rx: 12, ry: 9, stem: null, ledgerHalf: 14, noteX: 88, seqX0: 88, seqDx: 90,
  },
  /** JClefs (Meet the clefs): 326×120. */
  clefs: {
    topLine: 24, lineInset: 0, trebleClef: { x: 6, size: 84 }, bassClef: { x: 10, size: 70 },
    rx: 12, ry: 9, stem: null, ledgerHalf: 16, noteX: 150, seqX0: 110, seqDx: 50,
  },
} satisfies Record<string, StaffGeometry>;

export type StaffPreset = keyof typeof STAFF_PRESETS;

export function resolveGeometry(g: StaffGeometry | StaffPreset): StaffGeometry {
  return typeof g === 'string' ? STAFF_PRESETS[g] : g;
}

/** y (svg px) of a pitch's head centre on the given staff geometry. */
export function staffY(clef: Clef, p: Pitch, geometry: StaffGeometry | StaffPreset = 'kiki'): number {
  const g = resolveGeometry(geometry);
  const bottom = g.topLine + 4 * LINE_GAP;
  return bottom - (diatonicIndex(p) - BOTTOM_LINE[clef]) * STEP;
}

export const middleLineY = (g: StaffGeometry) => g.topLine + 2 * LINE_GAP;

/** y positions of ledger lines a head at `y` needs (above or below the five lines). */
export function ledgerYs(y: number, g: StaffGeometry): number[] {
  const top = g.topLine;
  const bottom = top + 4 * LINE_GAP;
  const out: number[] = [];
  for (let ly = bottom + LINE_GAP; ly <= y + 0.01; ly += LINE_GAP) out.push(ly);
  for (let ly = top - LINE_GAP; ly >= y - 0.01; ly -= LINE_GAP) out.push(ly);
  return out;
}

/** x of note `index` in a layout of `count` notes (sequence spreads along x, else stacked). */
export function staffNoteX(
  layout: 'single' | 'chord' | 'sequence',
  index: number,
  count: number,
  geometry: StaffGeometry | StaffPreset,
  width?: number,
): number {
  const g = resolveGeometry(geometry);
  if (layout !== 'sequence') return g.noteX;
  // Shrink spacing only if the melody would overflow the staff.
  const room = width === undefined ? Infinity : width - g.lineInset - g.rx - 8 - g.seqX0;
  const dx = count > 1 ? Math.min(g.seqDx, room / (count - 1)) : g.seqDx;
  return g.seqX0 + index * dx;
}

/** Board rule (JStaff): stem up when the head is on or below the middle line. */
export const stemUp = (y: number, g: StaffGeometry) => y >= middleLineY(g);
