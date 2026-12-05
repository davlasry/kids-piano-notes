import { useEffect, useState, type ReactNode } from 'react';
import { audio, type MusicTrack, type SfxName } from '../../audio';
import { engine } from '../../audio/engine';
import { VOICE_BASE, type VoiceManifest } from '../../audio/voice';
import { whiteKeys, type Pitch } from '../../core/notes';

const KEYS = whiteKeys('C3', 'D5');
const CHORDS: Record<string, Pitch[]> = {
  C: ['C4', 'E4', 'G4'],
  F: ['F4', 'A4', 'C5'],
  G: ['G4', 'B4', 'D5'],
  Am: ['A3', 'C4', 'E4'],
};
const SFX: SfxName[] = [
  'sparkle', 'hmm', 'pop', 'chomp', 'hop', 'splash', 'ding', 'peel', 'whoosh', 'clunk', 'fanfare', 'strum', 'yum',
  'call.lion', 'call.parrot', 'call.elephant', 'call.monkey', 'call.frog',
];
const TRACKS: MusicTrack[] = ['map', 'games', 'party'];

const btn = { minHeight: 48, minWidth: 48, padding: '6px 10px', margin: 3, borderRadius: 10, border: '1px solid #BFAF86', background: '#FFFDF6', font: '700 14px Nunito, system-ui', color: '#1F3B2A' } as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section style={{ marginBottom: 14 }}>
      <h2 style={{ font: '900 16px Nunito, system-ui', margin: '8px 0 4px' }}>{title}</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap' }}>{children}</div>
    </section>
  );
}

export default function AudioLab() {
  const [clips, setClips] = useState<string[]>([]);
  const [state, setState] = useState(engine.debugState());
  const [settings, setSettings] = useState({ sound: true, music: true, haptics: true });
  const [step, setStep] = useState(0);

  useEffect(() => {
    fetch(`${VOICE_BASE}manifest.json`)
      .then((r) => r.json() as Promise<VoiceManifest>)
      .then((m) => setClips(Object.keys(m.clips)))
      .catch(() => setClips([]));
    const id = setInterval(() => setState(engine.debugState()), 300);
    (window as { __audioLab?: unknown }).__audioLab = { debug: () => engine.debugState(), audio };
    return () => clearInterval(id);
  }, []);

  const toggle = (k: keyof typeof settings) => {
    const next = { ...settings, [k]: !settings[k] };
    setSettings(next);
    audio.applySettings(next);
  };

  return (
    <div style={{ padding: 16, background: '#F4EEDC', minHeight: '100vh', color: '#1F3B2A', font: '600 14px Nunito, system-ui' }}>
      <h1 style={{ font: '900 22px Nunito, system-ui', margin: '0 0 6px' }}>Audio lab</h1>
      <div data-testid="audio-state" style={{ marginBottom: 8 }}>
        context: <b>{state.context}</b> · piano: <b>{state.piano}</b> · music: <b>{state.music ?? 'off'}</b> · peak: <b>{state.peak.toFixed(2)}</b>
      </div>
      <Section title="Setup">
        <button style={btn} onClick={() => void audio.unlock()}>Unlock</button>
        {(['sound', 'music', 'haptics'] as const).map((k) => (
          <button key={k} style={btn} onClick={() => toggle(k)}>
            {k}: {settings[k] ? 'on' : 'off'}
          </button>
        ))}
        <button style={btn} onClick={() => audio.haptic([30, 40, 30])}>Haptic party</button>
      </Section>
      <Section title="Piano keys C3–D5">
        {KEYS.map((p) => (
          <button key={p} style={btn} onClick={() => audio.playNote(p)}>{p}</button>
        ))}
      </Section>
      <Section title="Chords">
        {Object.entries(CHORDS).map(([name, ps]) => (
          <button key={name} style={btn} onClick={() => audio.playChord(ps)}>{name}</button>
        ))}
        {Object.entries(CHORDS).map(([name, ps]) => (
          <button key={`s${name}`} style={btn} onClick={() => audio.playChord(ps, { strum: 0.05, duration: 2.2 })}>{name} strum</button>
        ))}
        <button style={btn} onClick={() => audio.playSequence(['E4', 'D4', 'C4', 'D4', 'E4', 'E4', 'E4'], 420)}>Mary (seq)</button>
      </Section>
      <Section title="SFX">
        {SFX.map((n) => (
          <button
            key={n}
            style={btn}
            onClick={() => {
              if (n === 'ding') {
                audio.sfx('ding', { step });
                setStep((s) => (s + 1) % 6);
              } else audio.sfx(n, n === 'sparkle' ? { pitch: 'G4' } : undefined);
            }}
          >
            {n === 'ding' ? `ding #${step}` : n}
          </button>
        ))}
      </Section>
      <Section title="Music">
        {TRACKS.map((t) => (
          <button key={t} style={btn} onClick={() => audio.music(t)}>▶ {t}</button>
        ))}
        <button style={btn} onClick={() => audio.music(null)}>■ stop</button>
      </Section>
      <Section title={`Voice (${clips.length})`}>
        {clips.map((c) => (
          <button key={c} style={btn} onClick={() => audio.voice(c)}>{c.replace(/^(note|say)\./, '')}</button>
        ))}
      </Section>
    </div>
  );
}
