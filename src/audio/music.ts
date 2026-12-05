import * as Tone from './tone';
import { buildScore, LOOP_BARS, MUSIC_BPM, toBBS, type MusicEvent } from './musicScore';
import type { MusicTrack } from './types';

const FADE_IN = 0.8;
const FADE_OUT = 0.6;

/** Procedural marimba + bass + shaker loops on the Tone transport, faded through `fade` into the music bus. */
export class MusicPlayer {
  private current: MusicTrack | null = null;
  private part: Tone.Part<MusicEvent & { time: string }> | null = null;
  private instruments: { mallet: Tone.PolySynth<Tone.FMSynth>; bass: Tone.MonoSynth; shaker: Tone.NoiseSynth } | null = null;
  private readonly fade: GainNode;
  private stopTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly ctx: BaseAudioContext,
    output: AudioNode,
  ) {
    this.fade = ctx.createGain();
    this.fade.gain.value = 0;
    this.fade.connect(output);
  }

  private ensureInstruments() {
    if (this.instruments) return this.instruments;
    // Wooden mallet: FM with a fast-decaying modulator, no sustain.
    const mallet = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 4,
      modulationIndex: 3,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.002, decay: 0.5, sustain: 0, release: 0.4 },
      modulation: { type: 'sine' },
      modulationEnvelope: { attack: 0.002, decay: 0.12, sustain: 0, release: 0.1 },
    });
    mallet.maxPolyphony = 8;
    mallet.volume.value = -6;
    const bass = new Tone.MonoSynth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.01, decay: 0.4, sustain: 0.3, release: 0.4 },
      filterEnvelope: { attack: 0.01, decay: 0.2, sustain: 0.5, release: 0.4, baseFrequency: 200, octaves: 1.5 },
    });
    bass.volume.value = -8;
    const shakerFilter = new Tone.Filter(7000, 'highpass');
    const shaker = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.004, decay: 0.06, sustain: 0, release: 0.02 } });
    shaker.volume.value = -22;
    shaker.connect(shakerFilter);
    mallet.connect(this.fade);
    bass.connect(this.fade);
    shakerFilter.connect(this.fade);
    this.instruments = { mallet, bass, shaker };
    return this.instruments;
  }

  isPlaying(): MusicTrack | null {
    return this.current;
  }

  play(track: MusicTrack): void {
    if (this.current === track) return;
    const wasPlaying = this.current !== null;
    this.current = track;
    clearTimeout(this.stopTimer);
    if (wasPlaying) {
      this.rampTo(0, FADE_OUT * 0.6);
      this.stopTimer = setTimeout(() => this.startTrack(track), FADE_OUT * 600);
    } else {
      this.startTrack(track);
    }
  }

  stop(): void {
    if (this.current === null) return;
    this.current = null;
    clearTimeout(this.stopTimer);
    this.rampTo(0, FADE_OUT);
    this.stopTimer = setTimeout(() => this.teardownPart(), FADE_OUT * 1000 + 50);
  }

  private startTrack(track: MusicTrack): void {
    try {
      this.teardownPart();
      const inst = this.ensureInstruments();
      const transport = Tone.getContext().transport;
      transport.bpm.value = MUSIC_BPM;
      const sixteenth = 60 / MUSIC_BPM / 4;
      const events = buildScore(track).map((e) => ({ ...e, time: toBBS(e.at) }));
      const part = new Tone.Part<MusicEvent & { time: string }>((time, e) => {
        const dur = e.len * sixteenth;
        if (e.inst === 'shaker') inst.shaker.triggerAttackRelease(dur, time, e.vel);
        else if (e.inst === 'bass') inst.bass.triggerAttackRelease(Tone.Frequency(e.m, 'midi').toFrequency(), dur, time, e.vel);
        else inst.mallet.triggerAttackRelease(Tone.Frequency(e.m, 'midi').toFrequency(), dur, time, e.vel);
      }, events);
      part.loop = true;
      part.loopStart = 0;
      part.loopEnd = `${LOOP_BARS}m`;
      part.start(0);
      this.part = part;
      transport.position = 0;
      transport.start('+0.05');
      this.rampTo(1, FADE_IN);
    } catch {
      this.current = null;
    }
  }

  private teardownPart(): void {
    try {
      const transport = Tone.getContext().transport;
      transport.stop();
      transport.cancel();
      this.part?.dispose();
      this.instruments?.mallet.releaseAll();
    } catch {
      // ignore
    }
    this.part = null;
  }

  private rampTo(v: number, seconds: number): void {
    const t = this.ctx.currentTime;
    const g = this.fade.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(v, t + seconds);
  }
}
