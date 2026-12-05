import { describe, expect, it } from 'vitest';
import { audio } from './index';

describe('audio api without Web Audio', () => {
  it('never throws and stays locked', async () => {
    await expect(audio.unlock()).resolves.toBeUndefined();
    expect(audio.isUnlocked()).toBe(false);
    expect(() => {
      audio.playNote('C4');
      audio.playChord(['C4', 'E4', 'G4'], { strum: 0.05 });
      audio.sfx('sparkle', { pitch: 'G4' });
      audio.voice('say.yum');
      audio.music('map');
      audio.music(null);
      audio.haptic([30, 40, 30]);
      audio.applySettings({ sound: false, music: false, haptics: false });
    }).not.toThrow();
  });

  it('playSequence still calls onNote and can be cancelled', async () => {
    const seen: number[] = [];
    audio.playSequence(['C4', 'D4'], 1, (i) => seen.push(i));
    const cancel = audio.playSequence(['E4'], 50, () => seen.push(99));
    cancel();
    await new Promise((r) => setTimeout(r, 120));
    expect(seen).toEqual([0, 1]);
  });
});
