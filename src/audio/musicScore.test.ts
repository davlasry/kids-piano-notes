import { describe, expect, it } from 'vitest';
import { buildScore, LOOP_BARS, MUSIC_BPM, toBBS } from './musicScore';
import { PENTATONIC } from './sfx';
import type { MusicTrack } from './types';

const TRACKS: MusicTrack[] = ['map', 'games', 'party'];

describe('buildScore', () => {
  it.each(TRACKS)('%s stays in C major pentatonic', (t) => {
    for (const e of buildScore(t)) if (e.inst !== 'shaker') expect(PENTATONIC).toContain(e.m % 12);
  });

  it.each(TRACKS)('%s fits inside the loop so it wraps seamlessly', (t) => {
    const end = LOOP_BARS * 16;
    for (const e of buildScore(t)) {
      expect(e.at).toBeGreaterThanOrEqual(0);
      expect(e.at + e.len).toBeLessThanOrEqual(end);
    }
  });

  it('is deterministic and distinct per track', () => {
    expect(buildScore('map')).toEqual(buildScore('map'));
    expect(buildScore('map')).not.toEqual(buildScore('party'));
  });

  it('loops last 60-90 s at 90 BPM', () => {
    const seconds = (LOOP_BARS * 4 * 60) / MUSIC_BPM;
    expect(seconds).toBeGreaterThanOrEqual(60);
    expect(seconds).toBeLessThanOrEqual(90);
  });
});

describe('toBBS', () => {
  it('formats sixteenths', () => {
    expect(toBBS(0)).toBe('0:0:0');
    expect(toBBS(21)).toBe('1:1:1');
  });
});
