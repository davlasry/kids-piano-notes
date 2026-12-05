import { getLang, type Lang } from '../i18n';
import type { VoiceClip } from './types';

export interface VoiceManifest {
  voice: string;
  clips: Record<string, { file: string; text: string }>;
}

export const VOICE_BASE = `${import.meta.env.BASE_URL}audio/voice/`;

/** Lazily fetches + decodes voice clips once each, per language; failures resolve to null so callers never throw. */
export class VoiceBank {
  private readonly manifests = new Map<Lang, Promise<VoiceManifest | null>>();
  private readonly buffers = new Map<string, Promise<AudioBuffer | null>>();

  constructor(private readonly ctx: BaseAudioContext) {}

  loadManifest(lang: Lang = getLang()): Promise<VoiceManifest | null> {
    let m = this.manifests.get(lang);
    if (!m) {
      m = fetch(`${VOICE_BASE}${lang}/manifest.json`)
        .then((r) => (r.ok ? (r.json() as Promise<VoiceManifest>) : null))
        .catch(() => null);
      this.manifests.set(lang, m);
    }
    return m;
  }

  get(clip: VoiceClip): Promise<AudioBuffer | null> {
    const lang = getLang();
    const key = `${lang}/${clip}`;
    let p = this.buffers.get(key);
    if (!p) {
      p = this.loadManifest(lang)
        .then((m) => {
          const entry = m?.clips[clip];
          if (!entry) return null;
          return fetch(`${VOICE_BASE}${lang}/${entry.file}`)
            .then((r) => (r.ok ? r.arrayBuffer() : null))
            .then((ab) => (ab ? this.ctx.decodeAudioData(ab) : null));
        })
        .catch(() => null);
      this.buffers.set(key, p);
      // A failed load is retried next time (e.g. the network came back).
      void p.then((b) => {
        if (!b) this.buffers.delete(key);
      });
    }
    return p;
  }
}
