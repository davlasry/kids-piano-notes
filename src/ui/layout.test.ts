import { describe, expect, it } from 'vitest';
import { whiteKeys } from '../core/notes';
import { blackKeyHeight, blackKeyLefts } from './keyboardLayout';
import { ledgerYs, STAFF_PRESETS, staffNoteX, staffY, stemUp } from './staffGeometry';

describe('blackKeyLefts', () => {
  it('matches the 7-key boards (JStaff/JBridge/JRain/JunglePlay)', () => {
    expect(blackKeyLefts(whiteKeys('C4', 'B4'))).toEqual([10.3, 24.6, 53.2, 67.5, 81.8]);
    expect(blackKeyLefts(whiteKeys('C3', 'B3'))).toEqual([10.3, 24.6, 53.2, 67.5, 81.8]);
  });

  it('matches the 9-key JPicnic board', () => {
    expect(blackKeyLefts(whiteKeys('C4', 'D5'))).toEqual([7.6, 18.7, 40.9, 52.1, 63.2, 85.4]);
  });

  it('skips the E–F and B–C seams for ranges not starting on C', () => {
    expect(blackKeyLefts(whiteKeys('E4', 'G4')).length).toBe(1);
    expect(blackKeyLefts(whiteKeys('A4', 'D5')).length).toBe(2);
  });

  it('uses the boards black-key heights', () => {
    expect([230, 220, 200, 190].map((h) => blackKeyHeight(h, false))).toEqual([122, 116, 106, 100]);
    expect(blackKeyHeight(200, true)).toBe(104);
  });
});

describe('staffY', () => {
  it('reproduces JStaff note y (treble: 120 − step·8, bass: 80 − step·8)', () => {
    const treble = whiteKeys('C4', 'B4');
    const bass = whiteKeys('C3', 'B3');
    treble.forEach((p, i) => expect(staffY('treble', p, 'kiki')).toBe(120 - i * 8));
    bass.forEach((p, i) => expect(staffY('bass', p, 'kiki')).toBe(80 - i * 8));
  });

  it('puts the clef reference lines on the right line', () => {
    expect(staffY('treble', 'E4', 'kiki')).toBe(104);
    expect(staffY('treble', 'G4', 'clefs')).toBe(72);
    expect(staffY('bass', 'F3', 'clefs')).toBe(40);
    expect(staffY('treble', 'F4', 'rain')).toBe(136);
  });

  it('reproduces JBridge/JPicnic y (116 − step·8)', () => {
    expect(staffY('treble', 'C4', 'bridge')).toBe(116);
    expect(staffY('treble', 'D5', 'picnic')).toBe(116 - 8 * 8);
  });
});

describe('ledgers and stems', () => {
  const g = STAFF_PRESETS.kiki;
  it('adds a ledger for middle C in treble only', () => {
    expect(ledgerYs(staffY('treble', 'C4', g), g)).toEqual([120]);
    expect(ledgerYs(staffY('treble', 'D4', g), g)).toEqual([]);
    expect(ledgerYs(staffY('bass', 'C4', g), g)).toEqual([24]);
    expect(ledgerYs(staffY('treble', 'C5', g), g)).toEqual([]);
  });

  it('stems up on/below the middle line (JStaff rule)', () => {
    expect(stemUp(staffY('treble', 'B4', g), g)).toBe(true);
    expect(stemUp(staffY('treble', 'C5', g), g)).toBe(false);
  });

  it('spreads sequences like JBridge', () => {
    expect([0, 1, 2, 3, 4].map((i) => staffNoteX('sequence', i, 5, 'bridge', 338))).toEqual([110, 160, 210, 260, 310]);
    expect(staffNoteX('single', 0, 1, 'kiki')).toBe(196);
  });
});
