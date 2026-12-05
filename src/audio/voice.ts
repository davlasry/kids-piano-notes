import type { VoiceClip } from './types';

export interface VoiceManifest {
  voice: string;
  clips: Record<string, { file: string; text: string }>;
}

export const VOICE_BASE = `${import.meta.env.BASE_URL}audio/voice/`;

/** Lazily fetches + decodes voice clips once each; failures resolve to null so callers never throw. */
export class VoiceBank {
  private manifest: Promise<VoiceManifest | null> | null = null;
  private readonly buffers = new Map<VoiceClip, Promise<AudioBuffer | null>>();

  constructor(private readonly ctx: BaseAudioContext) {}

  loadManifest(): Promise<VoiceManifest | null> {
    this.manifest ??= fetch(`${VOICE_BASE}manifest.json`)
      .then((r) => (r.ok ? (r.json() as Promise<VoiceManifest>) : null))
      .catch(() => null);
    return this.manifest;
  }

  get(clip: VoiceClip): Promise<AudioBuffer | null> {
    let p = this.buffers.get(clip);
    if (!p) {
      p = this.loadManifest()
        .then((m) => {
          const entry = m?.clips[clip];
          if (!entry) return null;
          return fetch(`${VOICE_BASE}${entry.file}`)
            .then((r) => (r.ok ? r.arrayBuffer() : null))
            .then((ab) => (ab ? this.ctx.decodeAudioData(ab) : null));
        })
        .catch(() => null);
      this.buffers.set(clip, p);
      // A failed load is retried next time (e.g. the network came back).
      void p.then((b) => {
        if (!b) this.buffers.delete(clip);
      });
    }
    return p;
  }
}
