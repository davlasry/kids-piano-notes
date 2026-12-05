import { useState } from 'react';
import { getLang, solfegeName, t, type Lang } from '../i18n';
import { audio } from '../audio';
import { KikiFlying } from '../characters';
import { NOTE_IDS, type Pitch } from '../core/notes';
import { useFx } from '../fx';
import { useNav } from '../state/nav';
import { CtaButton, SpeakerIcon } from '../ui';
import './screens.css';

// [letter, fill, edge, pitch, tilt] — JTitle's P-I-A-N-O = Do Re Mi Fa Sol.
const LETTERS: readonly [string, string, string, Pitch, string][] = [
  ['P', '#FF5A5F', '#B8383D', 'C4', '-6deg'],
  ['I', '#FF9F1C', '#B86E0A', 'D4', '4deg'],
  ['A', '#FFD23F', '#B8941A', 'E4', '-3deg'],
  ['N', '#3DDC84', '#1F9A56', 'F4', '5deg'],
  ['O', '#2EC4B6', '#1A8C82', 'G4', '-4deg'],
];
// Hebrew tiles spell פסנתר right-to-left while the pitches still climb left-to-right like a keyboard.
const TILE_TEXT: Record<Lang, readonly string[]> = {
  he: ['ר', 'ת', 'נ', 'ס', 'פ'],
  fr: ['P', 'I', 'A', 'N', 'O'],
  en: ['P', 'I', 'A', 'N', 'O'],
};
const RAY = 'M-6 -70 H6 L3 -48 H-3 Z';

export function TitleScreen({ onUnlocked }: { onUnlocked?: () => void }) {
  const fx = useFx();
  const go = useNav((s) => s.go);
  const [hit, setHit] = useState<{ i: number; n: number } | null>(null);

  // First tap anywhere: Tone.start() must run synchronously inside this gesture (iOS).
  const unlock = () => {
    if (audio.isUnlocked()) return;
    void audio.unlock().then(() => {
      onUnlocked?.();
      audio.voice('say.welcome');
    });
  };

  return (
    <div
      onPointerDown={unlock}
      style={{
        position: 'relative', width: '100%', height: '100%', background: '#DFF3D8',
        fontFamily: "'Nunito', 'Rubik', system-ui, sans-serif", color: '#1F3B2A', overflow: 'hidden',
      }}
    >
      <div aria-hidden="true" style={{ position: 'absolute', right: 40, top: '11.4%', width: 0, height: 0 }}>
        <div className="amb" style={{ position: 'absolute', left: -70, top: -70, width: 140, height: 140, animation: 'shell-title-spin 24s linear infinite' }}>
          <svg width="140" height="140" viewBox="-70 -70 140 140">
            <g fill="#FFE9A8">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                <path key={a} d={RAY} transform={a ? `rotate(${a})` : undefined} />
              ))}
            </g>
          </svg>
        </div>
        <div style={{ position: 'absolute', left: -38, top: -38, width: 76, height: 76, borderRadius: '50%', background: '#FFD23F', boxShadow: '0 6px 0 rgba(31,59,42,.12)' }} />
      </div>

      <KikiFlying style={{ left: 0, top: '8.3%' }} />

      <svg aria-hidden="true" viewBox="0 0 390 844" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        <path d="M-20 844 V520 C60 470 140 560 220 510 C300 460 350 520 410 490 V844 Z" fill="#A8DB8F" />
        <path d="M-20 844 V640 C80 600 150 680 240 630 C310 595 360 640 410 625 V844 Z" fill="#6FBF73" />
      </svg>
      <svg aria-hidden="true" width="390" height="300" viewBox="0 0 390 300" style={{ position: 'absolute', left: 0, bottom: 0, width: '100%', height: 'auto', overflow: 'visible' }}>
        <g className="amb" style={{ transformOrigin: '30px 300px', animation: 'shell-title-sway 4.5s ease-in-out infinite' }}>
          <path d="M30 300 C0 230 10 150 60 110 C80 170 70 240 30 300 Z" fill="#2F6B45" />
        </g>
        <g className="amb" style={{ transformOrigin: '370px 300px', animation: 'shell-title-sway 5.2s ease-in-out -1.5s infinite' }}>
          <path d="M370 300 C400 220 390 140 340 100 C320 170 330 240 370 300 Z" fill="#2F6B45" />
        </g>
      </svg>

      {/* Bush and Leo sit on the hill line, which stretches with the screen height (board: 236 / 200 px of 844). */}
      <div aria-hidden="true" style={{ position: 'absolute', left: 22, bottom: '28%', width: 120, height: 100, overflow: 'hidden' }}>
        <div className="amb" style={{ position: 'absolute', left: 10, top: 10, animation: 'shell-title-peek 6s ease-in-out 2s infinite', transform: 'translateY(90px)' }}>
          <div style={{ width: 96, height: 96, borderRadius: '50%', background: '#E08A1E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ width: 70, height: 70, borderRadius: '50%', background: '#FFB547', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <div style={{ display: 'flex', gap: 16 }}>
                <div className="amb" style={{ width: 9, height: 9, borderRadius: '50%', background: '#1F3B2A', animation: 'shell-title-blink 3s infinite' }} />
                <div className="amb" style={{ width: 9, height: 9, borderRadius: '50%', background: '#1F3B2A', animation: 'shell-title-blink 3s infinite' }} />
              </div>
              <div style={{ width: 14, height: 9, background: '#7A2E1A', borderRadius: '0 0 8px 8px' }} />
            </div>
          </div>
        </div>
      </div>
      <svg aria-hidden="true" width="170" height="80" viewBox="0 0 170 80" style={{ position: 'absolute', left: 0, bottom: '23.7%' }}>
        <path d="M0 80 C0 40 30 20 55 34 C70 6 110 6 120 34 C140 20 170 36 165 80 Z" fill="#4E9A5E" />
      </svg>

      <div style={{ position: 'absolute', left: 0, right: 0, top: '22.5%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <div style={{ position: 'relative', display: 'flex', gap: 8 }}>
          {LETTERS.map(([, c, edge, pitch, tilt], i) => {
            const ch = TILE_TEXT[getLang()][i]!;
            const on = hit?.i === i;
            return (
              <div key={i} style={{ position: 'relative', animation: `shell-title-in .5s cubic-bezier(.3,1.5,.5,1) ${(0.1 + i * 0.09).toFixed(2)}s both` }}>
                <div className="amb" style={{ animation: `shell-title-bob 2.6s ease-in-out ${(-i * 0.35).toFixed(2)}s infinite` }}>
                  <button
                    key={on ? hit.n : 0}
                    type="button"
                    className="ui-btn"
                    aria-label={t('title.playNote', { note: solfegeName(NOTE_IDS[i]!) })}
                    onClick={() => {
                      fx.emit('keyTap', { pitch });
                      setHit((h) => ({ i, n: (h?.n ?? 0) + 1 }));
                    }}
                    style={{
                      font: 'inherit', width: 60, height: 74, border: 0, borderRadius: 18, background: c, color: '#1F3B2A',
                      fontSize: 44, fontWeight: 900, lineHeight: 1, boxShadow: `0 6px 0 ${edge}`, transform: `rotate(${tilt})`,
                      transformOrigin: '50% 100%', animation: on ? 'shell-title-boing .45s cubic-bezier(.3,.7,.4,1) both' : 'none',
                    }}
                  >
                    {ch}
                  </button>
                </div>
                <div
                  key={on ? `n${hit.n}` : 'n'}
                  aria-hidden="true"
                  style={{
                    position: 'absolute', left: 22, top: -10, fontSize: 22, fontWeight: 900, color: edge, opacity: 0, pointerEvents: 'none',
                    animation: on ? 'shell-title-float .9s ease-out both' : 'none',
                  }}
                >
                  ♪
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: 48, fontWeight: 900, letterSpacing: '.02em', color: '#2F6B45', animation: 'shell-title-pop .5s cubic-bezier(.3,1.6,.5,1) .7s both' }}>{t('app.jungle')}</div>
        <div style={{ fontSize: 16, fontWeight: 800, color: '#2F5A3C', animation: 'shell-title-pop .4s ease .9s both' }}>{t('title.tapLetters')}</div>
      </div>

      <CtaButton size="hero" icon="play" breathing onClick={() => go({ name: 'map' })} style={{ position: 'absolute', left: 24, right: 24, bottom: 60 }}>
        {t('title.play')}
      </CtaButton>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 22, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 800, color: '#FFFDF6' }}>
        <SpeakerIcon size={18} color="#FFFDF6" loud />
        {t('title.soundOn')}
      </div>
    </div>
  );
}
