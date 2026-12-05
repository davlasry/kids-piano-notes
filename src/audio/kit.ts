import { hzOf, NOISE_DURATIONS, type SynthKit } from './sfx';

/** Decaying white noise, shaped like the boards' noise(): amplitude (1 - i/len)². */
export class NoiseBank {
  private readonly buffers = new Map<number, AudioBuffer>();
  constructor(private readonly ctx: BaseAudioContext) {}

  prebuild(): void {
    for (const d of NOISE_DURATIONS) this.get(d);
  }

  get(dur: number): AudioBuffer {
    let b = this.buffers.get(dur);
    if (!b) {
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      b = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      this.buffers.set(dur, b);
    }
    return b;
  }
}

/** WebAudio port of the board scripts' tone()/noise()/piano(), routed to `out` instead of ctx.destination. */
export function createKit(ctx: BaseAudioContext, out: AudioNode, noise: NoiseBank): SynthKit {
  const kit: SynthKit = {
    tone(f, at, dur, type, vol, f2) {
      const t = ctx.currentTime + (at || 0);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * 0.8);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + dur + 0.05);
      o.onended = () => g.disconnect();
    },
    noise(at, dur, freq, vol) {
      const t = ctx.currentTime + (at || 0);
      const s = ctx.createBufferSource();
      s.buffer = noise.get(dur);
      const fl = ctx.createBiquadFilter();
      fl.type = 'bandpass';
      fl.frequency.value = freq || 1200;
      fl.Q.value = 0.9;
      const g = ctx.createGain();
      g.gain.value = vol || 0.2;
      s.connect(fl);
      fl.connect(g);
      g.connect(out);
      s.start(t);
      s.onended = () => g.disconnect();
    },
    piano(m, at, len = 1.4, vol = 0.2) {
      const f = hzOf(m);
      kit.tone(f, at, len, 'triangle', vol);
      kit.tone(f * 2, at, 0.5, 'sine', vol / 4);
      kit.tone(f * 4, at, 0.12, 'sine', vol / 10);
    },
  };
  return kit;
}
