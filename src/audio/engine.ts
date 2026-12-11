import * as Tone from './tone';
import { midi, type Pitch } from '../core/notes';
import { vibrate } from './haptics';
import { createKit, NoiseBank } from './kit';
import { dbToGain, duckPlan, gainAt, MIX_DB, type AutomationPoint } from './mix';
import { MusicPlayer } from './music';
import { Piano } from './piano';
import { playSfx, type SynthKit } from './sfx';
import type { AudioApi, MusicTrack, PlayOpts, SfxName, SfxOpts, VoiceClip } from './types';
import { VoiceBank } from './voice';

const NOTE_DURATION = 1.2;
const NOTE_VELOCITY = 0.85;
/** Piano notes duck the music only for their attack, not their whole ring-out. */
const NOTE_DUCK_HOLD = 0.35;
/** A voice clip that took longer than this to load is dropped: it would no longer match the moment. */
const VOICE_STALE_MS = 2500;

interface Graph {
  ctx: AudioContext;
  piano: Piano;
  sfxKit: SynthKit;
  sfxMute: GainNode;
  voiceBus: GainNode;
  duck: GainNode;
  music: MusicPlayer;
  voices: VoiceBank;
  meter: AnalyserNode;
  /** Hard mute after the limiter, closed while the app is in the background. */
  bgMute: GainNode;
}

function inUserGesture(): boolean {
  const ua = (typeof navigator !== 'undefined' ? navigator : undefined) as (Navigator & { userActivation?: { isActive: boolean } }) | undefined;
  // Browsers without the UserActivation API (older Safari): assume yes, resume() is harmless otherwise.
  return ua?.userActivation ? ua.userActivation.isActive : true;
}

function pageHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden';
}

class Engine implements AudioApi {
  private g: Graph | null = null;
  private unlocking: Promise<void> | null = null;
  // sound = SFX only; voice and piano notes always play because the kid can't play without them.
  private settings = { sound: true, music: true, haptics: true };
  private wantedTrack: MusicTrack | null = null;
  private duckPoints: AutomationPoint[] = [];
  private duckHold = 0;
  private voiceSource: AudioBufferSourceNode | null = null;
  private voiceRequest = 0;
  private lifecycleBound = false;

  /**
   * Creating the (suspended) AudioContext costs hundreds of ms on phones. Doing it while idle keeps the
   * first tap instant; the gesture then only resumes it.
   */
  prewarm(): void {
    try {
      if (!this.g) Tone.getContext();
    } catch {
      // ignore: unlock() will retry inside the gesture
    }
  }

  unlock(): Promise<void> {
    try {
      if (this.g) {
        if (this.g.ctx.state !== 'running' && !pageHidden()) void this.g.ctx.resume().catch(() => {});
        return this.unlocking ?? Promise.resolve();
      }
      // Tone.start() must run synchronously inside the gesture for iOS to allow audio.
      const started = Tone.start();
      const ctx = Tone.getContext().rawContext as unknown as AudioContext;
      if (!ctx || typeof ctx.createGain !== 'function') return Promise.resolve();
      this.g = this.buildGraph(ctx);
      this.bindLifecycle();
      this.primeIOS(ctx);
      this.g.piano.load();
      void this.g.voices.loadManifest();
      this.unlocking = Promise.resolve(started)
        .catch(() => {})
        .then(() => {
          if (this.wantedTrack && this.settings.music) this.g?.music.play(this.wantedTrack);
        });
      return this.unlocking;
    } catch {
      return Promise.resolve();
    }
  }

  isUnlocked(): boolean {
    return this.g?.ctx.state === 'running';
  }

  playNote(p: Pitch, opts: PlayOpts = {}): void {
    try {
      const g = this.ready();
      if (!g) return;
      const when = g.ctx.currentTime + Math.max(0, opts.at ?? 0);
      const dur = opts.duration ?? NOTE_DURATION;
      g.piano.play(midi(p), when, dur, opts.velocity ?? NOTE_VELOCITY);
      this.duckMusic(when + Math.min(dur, NOTE_DUCK_HOLD));
    } catch {
      // never throw into game code
    }
  }

  playChord(ps: Pitch[], opts: PlayOpts & { strum?: number } = {}): void {
    const strum = Math.max(0, opts.strum ?? 0);
    ps.forEach((p, i) => this.playNote(p, { ...opts, at: (opts.at ?? 0) + i * strum }));
  }

  playSequence(ps: Pitch[], gapMs: number, onNote?: (i: number) => void): () => void {
    this.ready();
    const timers = ps.map((p, i) =>
      setTimeout(() => {
        this.playNote(p);
        try {
          onNote?.(i);
        } catch {
          // a throwing callback must not stop the melody
        }
      }, i * gapMs),
    );
    return () => timers.forEach(clearTimeout);
  }

  sfx(name: SfxName, opts?: SfxOpts): void {
    try {
      if (!this.settings.sound) return;
      const g = this.ready();
      if (g) playSfx(g.sfxKit, name, opts);
    } catch {
      // ignore
    }
  }

  voice(clip: VoiceClip): void {
    try {
      const g = this.ready();
      if (!g) return;
      const req = ++this.voiceRequest;
      const asked = performance.now();
      void g.voices.get(clip).then((buf) => {
        if (!buf || req !== this.voiceRequest || performance.now() - asked > VOICE_STALE_MS) return;
        this.stopVoice();
        const src = g.ctx.createBufferSource();
        src.buffer = buf;
        src.connect(g.voiceBus);
        src.start();
        src.onended = () => {
          if (this.voiceSource === src) this.voiceSource = null;
        };
        this.voiceSource = src;
        this.duckMusic(g.ctx.currentTime + buf.duration);
      });
    } catch {
      // ignore
    }
  }

  music(track: MusicTrack | null): void {
    try {
      this.wantedTrack = track;
      if (!this.g) {
        if (track && inUserGesture()) void this.unlock();
        return;
      }
      if (track && this.settings.music) this.g.music.play(track);
      else this.g.music.stop();
    } catch {
      // ignore
    }
  }

  haptic(pattern: number | number[]): void {
    vibrate(pattern, this.settings.haptics);
  }

  applySettings(s: { sound: boolean; music: boolean; haptics: boolean }): void {
    try {
      this.settings = { ...s };
      if (!this.g) return;
      const t = this.g.ctx.currentTime;
      this.g.sfxMute.gain.setTargetAtTime(s.sound ? 1 : 0, t, 0.02);
      if (s.music && this.wantedTrack) this.g.music.play(this.wantedTrack);
      else this.g.music.stop();
    } catch {
      // ignore
    }
  }

  /** For the dev lab: what is actually producing the piano sound. */
  debugState(): { context: string; piano: 'sampler' | 'synth' | 'none'; music: MusicTrack | null; peak: number } {
    let peak = 0;
    if (this.g) {
      const buf = new Float32Array(this.g.meter.fftSize);
      this.g.meter.getFloatTimeDomainData(buf);
      for (const v of buf) peak = Math.max(peak, Math.abs(v));
    }
    return {
      context: this.g?.ctx.state ?? 'none',
      piano: this.g ? (this.g.piano.isSampled() ? 'sampler' : 'synth') : 'none',
      music: this.g?.music.isPlaying() ?? null,
      peak: Math.round(peak * 1000) / 1000,
    };
  }

  /** Context if sound can be scheduled now; triggers unlock when called from a gesture. */
  private ready(): Graph | null {
    if (!this.g || this.g.ctx.state !== 'running') {
      if (!inUserGesture()) return this.g && this.g.ctx.state === 'running' ? this.g : null;
      void this.unlock();
    }
    return this.g;
  }

  private buildGraph(ctx: AudioContext): Graph {
    const bus = (db: number, out: AudioNode) => {
      const n = ctx.createGain();
      n.gain.value = dbToGain(db);
      n.connect(out);
      return n;
    };
    // Gentle limiter so fanfare + voice + piano stacking never clips.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 6;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.2;
    const bgMute = ctx.createGain();
    bgMute.gain.value = pageHidden() ? 0 : 1;
    bgMute.connect(ctx.destination);
    limiter.connect(bgMute);
    const master = bus(0, limiter);
    const meter = ctx.createAnalyser();
    meter.fftSize = 2048;
    master.connect(meter);

    const voiceBus = bus(MIX_DB.voice, master);
    const pianoBus = bus(MIX_DB.piano, master);
    const sfxBus = bus(MIX_DB.sfx, master);
    const sfxMute = bus(0, sfxBus);
    sfxMute.gain.value = this.settings.sound ? 1 : 0;
    const duck = bus(0, master);
    const musicBus = bus(MIX_DB.music, duck);

    const noise = new NoiseBank(ctx);
    noise.prebuild();
    return {
      ctx,
      piano: new Piano(createKit(ctx, pianoBus, noise), pianoBus),
      sfxKit: createKit(ctx, sfxMute, noise),
      sfxMute,
      voiceBus,
      duck,
      music: new MusicPlayer(ctx, musicBus),
      voices: new VoiceBank(ctx),
      meter,
      bgMute,
    };
  }

  /**
   * Browsers (iOS PWAs especially) keep a running AudioContext audible after the app goes to the background,
   * so the music loop would play on from the home screen. On hide: hard-mute the output, pause the music
   * transport, drop any voice line and suspend the context; each step alone is not reliable on every
   * browser. On return: resume and unmute; if the browser refuses a resume outside a gesture, the next tap
   * resumes via ready().
   */
  private bindLifecycle(): void {
    if (this.lifecycleBound || typeof document === 'undefined') return;
    this.lifecycleBound = true;
    let wasHidden = false;
    const sync = () => {
      const g = this.g;
      if (!g) return;
      const hidden = pageHidden();
      if (hidden === wasHidden) return;
      wasHidden = hidden;
      try {
        const t = g.ctx.currentTime;
        const mute = g.bgMute.gain;
        const transport = Tone.getContext().transport;
        if (hidden) {
          mute.cancelScheduledValues(t);
          mute.setValueAtTime(0, t);
          mute.value = 0;
          this.stopVoice();
          if (transport.state === 'started') transport.pause();
          if (g.ctx.state !== 'closed') void g.ctx.suspend().catch(() => {});
        } else {
          if (g.ctx.state !== 'running') void g.ctx.resume().catch(() => {});
          if (g.music.isPlaying() && transport.state === 'paused') transport.start();
          mute.cancelScheduledValues(t);
          mute.setValueAtTime(0, t);
          mute.linearRampToValueAtTime(1, t + 0.15);
        }
      } catch {
        // never throw from a lifecycle event
      }
    };
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('pagehide', sync);
    window.addEventListener('pageshow', sync);
    document.addEventListener('freeze', sync);
    document.addEventListener('resume', sync);
  }

  /** Older iOS only unlocks Web Audio after a buffer actually plays inside the gesture. */
  private primeIOS(ctx: AudioContext): void {
    try {
      const src = ctx.createBufferSource();
      src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // ignore
    }
  }

  private duckMusic(holdUntil: number): void {
    const g = this.g;
    if (!g || !g.music.isPlaying()) return;
    const now = g.ctx.currentTime;
    const current = this.duckPoints.length ? gainAt(this.duckPoints, now) : 1;
    const plan = duckPlan(now, holdUntil, current, this.duckHold > now ? this.duckHold : 0);
    const param = g.duck.gain;
    param.cancelScheduledValues(now);
    for (const p of plan.points) {
      if (p.kind === 'set') param.setValueAtTime(p.v, p.t);
      else param.linearRampToValueAtTime(p.v, p.t);
    }
    this.duckPoints = plan.points;
    this.duckHold = plan.holdUntil;
  }

  private stopVoice(): void {
    try {
      this.voiceSource?.stop();
    } catch {
      // already stopped
    }
    this.voiceSource = null;
  }
}

export const engine = new Engine();
