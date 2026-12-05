import { describe, expect, it } from 'vitest';
import { dingMidi, hzOf, NOISE_DURATIONS, PENTATONIC, playSfx, sparkleMidis, type SynthKit } from './sfx';
import type { SfxName } from './types';

const ALL: SfxName[] = [
  'sparkle', 'hmm', 'pop', 'chomp', 'hop', 'splash', 'ding', 'peel', 'whoosh', 'clunk', 'fanfare', 'strum', 'yum',
  'call.lion', 'call.parrot', 'call.elephant', 'call.monkey', 'call.frog',
];

function recorder() {
  const calls: { kind: string; args: unknown[] }[] = [];
  const kit: SynthKit = {
    tone: (...args) => void calls.push({ kind: 'tone', args }),
    noise: (...args) => void calls.push({ kind: 'noise', args }),
    piano: (...args) => void calls.push({ kind: 'piano', args }),
  };
  return { kit, calls };
}

describe('sparkleMidis', () => {
  it('matches the board chime by default', () => {
    expect(sparkleMidis()).toEqual([84, 88, 91, 96, 100]);
  });
  it('starts one octave above the played note', () => {
    expect(sparkleMidis('C5')).toEqual([84, 88, 91, 96, 100]);
    expect(sparkleMidis('G4')[0]).toBe(79);
    expect(sparkleMidis('F4')).toEqual([77, 79, 84, 88, 91]);
  });
});

describe('dingMidi', () => {
  it('rises through the pentatonic per step', () => {
    expect([0, 1, 2, 3, 4, 5].map(dingMidi)).toEqual([84, 86, 88, 91, 93, 96]);
    for (let s = 0; s < 10; s++) expect(PENTATONIC).toContain(dingMidi(s) % 12);
  });
});

describe('playSfx', () => {
  it('produces sound for every SfxName', () => {
    for (const name of ALL) {
      const { kit, calls } = recorder();
      playSfx(kit, name);
      expect(calls.length, name).toBeGreaterThan(0);
    }
  });

  it('offsets every voice by opts.at', () => {
    const { kit, calls } = recorder();
    playSfx(kit, 'chomp', { at: 1 });
    const ats = calls.map((c) => c.args[0] as number);
    expect(ats[0]).toBe(1);
    expect(ats[1]).toBeCloseTo(1.14, 9);
  });

  it('only uses pre-built noise lengths', () => {
    for (const name of ALL) {
      const { kit, calls } = recorder();
      playSfx(kit, name);
      for (const c of calls.filter((c) => c.kind === 'noise')) expect(NOISE_DURATIONS).toContain(c.args[1]);
    }
  });

  it('keeps pitched sfx on the C major pentatonic', () => {
    const { kit, calls } = recorder();
    playSfx(kit, 'ding', { step: 3 });
    const f = calls[0]!.args[0] as number;
    expect(f).toBeCloseTo(hzOf(91), 6);
  });
});
