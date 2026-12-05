import * as Tone from './tone';
import type { SynthKit } from './sfx';

/** Salamander Grand Piano (CC-BY 3.0, Alexander Holm). Fetched at runtime; the service worker caches it. */
export const SALAMANDER_BASE_URL = 'https://tonejs.github.io/audio/salamander/';

/** A, C, D#, F# per octave from C3 to C6 — Tone.Sampler repitches the gaps by ≤ 1.5 semitones. */
export function salamanderUrls(): Record<string, string> {
  const urls: Record<string, string> = {};
  for (let oct = 3; oct <= 6; oct++) {
    urls[`C${oct}`] = `C${oct}.mp3`;
    if (oct === 6) break;
    urls[`D#${oct}`] = `Ds${oct}.mp3`;
    urls[`F#${oct}`] = `Fs${oct}.mp3`;
    urls[`A${oct}`] = `A${oct}.mp3`;
  }
  return urls;
}

/** Sampler once loaded, the boards' triangle+harmonics piano until then (or forever if offline and uncached). */
export class Piano {
  private sampler: Tone.Sampler | null = null;
  private ready = false;

  constructor(
    private readonly fallback: SynthKit,
    private readonly output: AudioNode,
  ) {}

  load(): void {
    if (this.sampler) return;
    try {
      this.sampler = new Tone.Sampler({
        urls: salamanderUrls(),
        baseUrl: SALAMANDER_BASE_URL,
        release: 1,
        onload: () => {
          this.ready = true;
        },
        onerror: () => {
          this.ready = false;
        },
      });
      this.sampler.connect(this.output);
    } catch {
      this.sampler = null;
    }
  }

  isSampled(): boolean {
    return this.ready && !!this.sampler?.loaded;
  }

  /** `when` is absolute context time. */
  play(m: number, when: number, duration: number, velocity: number): void {
    if (this.isSampled()) {
      try {
        this.sampler!.triggerAttackRelease(Tone.Frequency(m, 'midi').toFrequency(), duration, when, velocity);
        return;
      } catch {
        // fall through to the synth
      }
    }
    const at = Math.max(0, when - Tone.getContext().currentTime);
    this.fallback.piano(m, at, duration + 0.2, 0.2 * velocity);
  }

  stopAll(): void {
    try {
      this.sampler?.releaseAll();
    } catch {
      // ignore
    }
  }
}
