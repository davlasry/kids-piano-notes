import { useEffect, useRef, useState } from 'react';
import { audio } from '../audio';
import { useSayOnMount } from '../audio/useSay';
import { t } from '../i18n';
import { Character } from '../characters';
import { nextStopAfter, stopIndex } from '../core/journey';
import { stickerById, stickerLabel } from '../core/stickers';
import { useFx } from '../fx';
import { useNav } from '../state/nav';
import { useGameStore } from '../state/store';
import type { SessionResult } from '../state/types';
import { CtaButton, PillButton } from '../ui';
import { useBox } from './useBox';
import './screens.css';

const STAR = 'M15 2l3.6 7.6 8.2 1-6 5.7 1.6 8.2L15 20.4 7.6 24.5l1.6-8.2-6-5.7 8.2-1z';
const TWINKLES = [
  { x: 40, y: 150, d: '1.8s' }, { x: 330, y: 130, d: '2.2s' }, { x: 60, y: 420, d: '2.6s' },
  { x: 320, y: 400, d: '1.6s' }, { x: 24, y: 300, d: '2.4s' }, { x: 350, y: 280, d: '2s' },
];

export function RewardScreen({ result }: { result: SessionResult }) {
  const fx = useFx();
  const go = useNav((s) => s.go);
  const notation = useGameStore((s) => s.settings.notation);
  const [peeled, setPeeled] = useState(false);
  const [peeling, setPeeling] = useState(false);
  const [rootRef, box] = useBox<HTMLDivElement>();
  const peelRef = useRef<HTMLButtonElement>(null);
  useSayOnMount('say.greatJob', 700);

  useEffect(() => {
    const t = setTimeout(() => fx.emit('sessionEnd'), 80);
    return () => clearTimeout(t);
  }, [fx]);
  useEffect(() => {
    if (!peeling) return;
    const t = setTimeout(() => setPeeling(false), 650);
    return () => clearTimeout(t);
  }, [peeling]);

  const sticker = result.sticker ? stickerById(result.sticker) : undefined;
  const levelNo = stopIndex(result.mode, result.level) + 1;
  const next = nextStopAfter(result.mode, result.level);
  // Card shrinks on short phones so the buttons stay on screen (board: 844 tall).
  const cardZoom = Math.max(0.68, Math.min(1, (box.h - 400) / 256));
  const peel = () => {
    if (peeled) return;
    setPeeled(true);
    setPeeling(true);
    if (sticker) audio.voice('say.newSticker');
    const r = peelRef.current?.getBoundingClientRect();
    fx.emit('stickerPeel', { at: r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined, color: sticker?.fill });
  };

  return (
    <div
      ref={rootRef}
      style={{
        width: '100%', height: '100%', boxSizing: 'border-box', background: '#FFE9A8', fontFamily: "'Nunito', 'Rubik', system-ui, sans-serif", color: '#1F3B2A',
        display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 'clamp(20px, 7.6dvh, 64px) 20px clamp(16px, 3.3dvh, 28px)', gap: 14,
        overflow: 'hidden', position: 'relative',
      }}
    >
      <div aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '42.6%', width: 0, height: 0 }}>
        <div className="amb" style={{ position: 'absolute', left: -520, top: -520, width: 1040, height: 1040, animation: 'shell-reward-spin 40s linear infinite' }}>
          <svg width="1040" height="1040" viewBox="-520 -520 1040 1040">
            {Array.from({ length: 12 }, (_, i) => (
              <path key={i} d="M0 0 L-60 -520 L60 -520 Z" fill="#FFD978" transform={`rotate(${i * 30})`} />
            ))}
          </svg>
        </div>
      </div>
      <svg aria-hidden="true" width="390" height="260" viewBox="0 0 390 260" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, bottom: 0, width: '100%' }}>
        <path d="M-10 260 V120 C60 80 120 150 200 110 C280 70 330 130 400 100 V260 Z" fill="#8CC77A" />
        <path d="M-10 260 V190 C80 160 150 210 230 180 C300 155 350 190 400 175 V260 Z" fill="#4E9A5E" />
      </svg>
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
        {TWINKLES.map((t) => (
          <div
            key={`${t.x}-${t.y}`}
            className="amb"
            style={{ position: 'absolute', left: `${(t.x / 390) * 100}%`, top: `${(t.y / 844) * 100}%`, animation: `shell-reward-twinkle ${t.d} ease-in-out infinite` }}
          >
            <svg width="18" height="18" viewBox="0 0 20 20">
              <path d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0 Z" fill="#FFFDF6" />
            </svg>
          </div>
        ))}
      </div>
      {/* DELIGHT "Session end: dim" — a brief shade that lifts as the party starts. */}
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'rgba(31,59,42,.28)', pointerEvents: 'none', animation: 'shell-reward-dim .7s ease-out .1s both' }} />

      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, animation: 'shell-reward-pop .5s cubic-bezier(.3,1.6,.5,1) both' }}>
        <div style={{ fontSize: 18, fontWeight: 900, color: '#7A5A10' }}>{levelNo > 0 ? t('reward.levelDone', { n: levelNo }) : t('reward.allDone')}</div>
        <div style={{ fontSize: 38, fontWeight: 900, lineHeight: 1 }}>{t('reward.great')}</div>
      </div>

      <div role="img" aria-label={`${result.stars} of 3 stars`} data-testid="reward-stars" data-stars={result.stars} style={{ position: 'relative', display: 'flex', gap: 8, alignItems: 'flex-end' }}>
        {[0, 1, 2].map((j) => {
          const earned = j < result.stars;
          const size = j === 1 ? 76 : 58;
          return (
            <div
              key={j}
              data-earned={earned}
              style={{ opacity: 0, transformOrigin: 'center', animation: `shell-reward-stamp .45s cubic-bezier(.3,1.4,.5,1) ${(0.6 + j * 0.26).toFixed(2)}s both` }}
            >
              <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
                <path
                  d={STAR}
                  fill={earned ? '#FFC940' : '#FFF6D6'}
                  stroke={earned ? '#C78A10' : '#E2C77A'}
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                  strokeDasharray={earned ? undefined : '2 2'}
                />
              </svg>
            </div>
          );
        })}
      </div>

      <div style={{ position: 'relative', width: 230, height: 250, marginTop: 6, zoom: cardZoom, flexShrink: 0 }}>
        <div style={{ position: 'absolute', inset: 0, background: '#FFFDF6', borderRadius: 26, boxShadow: '0 6px 0 rgba(31,59,42,.18), 0 18px 30px rgba(31,59,42,.12)', transform: 'rotate(-2deg)' }} />
        <div
          style={{
            position: 'absolute', left: 25, top: 20, width: 180, height: 180, opacity: peeled ? 1 : 0,
            animation: peeled ? 'shell-reward-bounce .6s cubic-bezier(.3,1.5,.5,1) .25s both' : 'none',
          }}
        >
          <div style={{ position: 'relative', width: 180, height: 180, borderRadius: '50%', background: '#FFFFFF', boxShadow: '0 6px 14px rgba(31,59,42,.25)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <StickerArt result={result} />
            <div
              style={{
                position: 'absolute', top: -20, bottom: -20, left: 0, width: 50, background: 'rgba(255,255,255,.75)', filter: 'blur(4px)',
                transform: 'translateX(-140%) skewX(-20deg)', animation: peeled ? 'shell-reward-shine .9s ease-in-out .9s both' : 'none',
              }}
            />
          </div>
        </div>
        {(!peeled || peeling) && (
          <button
            ref={peelRef}
            type="button"
            className="ui-btn"
            onClick={peel}
            aria-label={t('reward.peelAria')}
            style={{
              font: 'inherit', position: 'absolute', left: 15, top: 10, width: 200, height: 200, border: 0, padding: 0, background: 'transparent',
              transformOrigin: '0% 100%', animation: peeling ? 'shell-reward-peel .6s cubic-bezier(.5,0,.7,.4) both' : 'shell-reward-invite 2.4s ease-in-out 1.4s infinite',
            }}
          >
            <div style={{ width: 200, height: 200, borderRadius: '50%', background: '#FF8A3D', boxShadow: '0 6px 0 #C25A16', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, color: '#1F3B2A', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', right: -6, top: -6, width: 70, height: 70, background: '#FFD6C2', borderRadius: '0 0 0 70px', boxShadow: '-4px 4px 0 rgba(31,59,42,.15)' }} />
              <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1 }}>?</div>
              <div style={{ fontSize: 20, fontWeight: 900 }}>{t('reward.peel')}</div>
            </div>
          </button>
        )}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 12, textAlign: 'center', fontSize: 18, fontWeight: 900, opacity: peeled ? 1 : 0, transition: 'opacity .3s ease .5s' }}>
          {sticker ? t('reward.newSticker', { name: stickerLabel(sticker, notation) }) : t('reward.superStar')}
        </div>
      </div>

      <div style={{ flex: 1 }} />

      <div style={{ position: 'relative', alignSelf: 'stretch', display: 'flex', flexDirection: 'column', gap: 12, animation: 'shell-reward-in .5s ease-out 1.6s both' }}>
        {sticker ? (
          <CtaButton icon="book" size="lg" fontSize={22} onClick={() => go({ name: 'stickers' })}>
            {t('reward.book')}
          </CtaButton>
        ) : (
          next && (
            <CtaButton icon="play" size="lg" fontSize={22} onClick={() => go({ name: 'play', mode: next.mode, level: next.level })}>
              {t('reward.next')}
            </CtaButton>
          )
        )}
        <PillButton size="lg" onClick={() => go({ name: 'map' })} style={{ boxShadow: '0 4px 0 rgba(31,59,42,.18)' }}>
          {t('reward.back')}
        </PillButton>
      </div>
    </div>
  );
}

function StickerArt({ result }: { result: SessionResult }) {
  const sticker = result.sticker ? stickerById(result.sticker) : undefined;
  const inner = { width: 156, height: 156, borderRadius: '50%', display: 'flex', justifyContent: 'center', overflow: 'hidden' } as const;
  if (sticker?.animal) {
    return (
      <div style={{ ...inner, background: '#CFE8B8', alignItems: 'flex-end' }}>
        <div className="amb" style={{ animation: 'shell-reward-bob 2.4s ease-in-out infinite' }}>
          <Character animal={sticker.animal} size={120} aria-label={t('reward.stickerAria', { name: t(`name.${sticker.animal}`) })} />
        </div>
      </div>
    );
  }
  return (
    <div style={{ ...inner, background: sticker?.fill ?? '#FFC940', alignItems: 'center' }}>
      <div
        className="amb"
        role="img"
        aria-label={t('reward.stickerAria', { name: sticker ? stickerLabel(sticker, 'solfege') : t('sticker.star') })}
        style={{ fontFamily: "'Noto Music', serif", fontSize: 92, lineHeight: 1, color: '#1F3B2A', animation: 'shell-reward-bob 2.4s ease-in-out infinite' }}
      >
        {sticker ? sticker.glyph : '★'}
      </div>
    </div>
  );
}
