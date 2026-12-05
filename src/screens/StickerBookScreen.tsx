import { AnimalAvatar } from '../characters';
import { useSayOnMount } from '../audio/useSay';
import { t, tn } from '../i18n';
import { nextLockedMode } from '../core/journey';
import { STICKERS, STICKER_TOTAL, stickerLabel, type Sticker } from '../core/stickers';
import { useNav } from '../state/nav';
import { useGameStore } from '../state/store';
import { IconButton } from '../ui';
import './screens.css';

const TILTS = ['-3deg', '2deg', '-1deg', '3deg', '-2deg', '1deg', '2deg', '-3deg', '1deg'];

/** Sticker face: animals draw their avatar, others a colored circle with a Noto Music glyph (JStickers). */
export function StickerFace({ sticker, size = 54, glyphSize = 30 }: { sticker: Sticker; size?: number; glyphSize?: number }) {
  if (sticker.animal) return <AnimalAvatar animal={sticker.animal} size={size} aria-label={t(`name.${sticker.animal}`)} />;
  return (
    <div
      aria-hidden="true"
      style={{
        width: size, height: size, borderRadius: '50%', background: sticker.fill, display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: "'Noto Music', serif", fontSize: glyphSize, color: '#1F3B2A',
      }}
    >
      {sticker.glyph}
    </div>
  );
}

export function StickerBookScreen() {
  useSayOnMount('say.stickerBook');
  const go = useNav((s) => s.go);
  const progress = useGameStore((s) => s.progress);
  const notation = useGameStore((s) => s.settings.notation);
  const owned = new Set(progress.stickers);
  const next = nextLockedMode(progress);

  return (
    <div
      style={{
        width: '100%', height: '100%', boxSizing: 'border-box', background: '#2F6B45', fontFamily: "'Nunito', 'Rubik', system-ui, sans-serif", color: '#1F3B2A',
        display: 'flex', flexDirection: 'column', padding: 'clamp(16px, 6.2dvh, 52px) 14px clamp(14px, 2.8dvh, 24px)', gap: 14, overflow: 'hidden',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <IconButton icon="back" ariaLabel={t('back.map')} onClick={() => go({ name: 'map' })} style={{ boxShadow: 'none' }} />
        <div style={{ fontSize: 26, fontWeight: 900, color: '#FFFDF6' }}>{t('book.title')}</div>
      </div>

      <div
        style={{
          flex: 1, minHeight: 0, background: '#F4EEDC', borderRadius: 26, padding: '18px 14px', boxShadow: '0 6px 0 #1F4A30',
          display: 'flex', flexDirection: 'column', gap: 14,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <div style={{ fontSize: 20, fontWeight: 900 }}>{t('book.friends')}</div>
          <div data-testid="sticker-count" style={{ fontSize: 15, fontWeight: 800, color: '#3E7A4F' }}>
            {owned.size} of {STICKER_TOTAL}
          </div>
        </div>
        <div className="shell-scroll" style={{ flex: 1, minHeight: 0, margin: '-6px -6px', padding: 6 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
            {STICKERS.map((s, i) => {
              const got = owned.has(s.id);
              return (
                <div
                  key={s.id}
                  data-sticker={got ? s.id : 'empty'}
                  style={{
                    aspectRatio: '1', borderRadius: 22, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
                    background: got ? '#FFFDF6' : 'transparent', border: got ? 0 : '3px dashed #BFAF86', transform: `rotate(${got ? TILTS[i % TILTS.length] : '0deg'})`,
                    boxShadow: got ? '0 3px 0 rgba(31,59,42,.18), 0 8px 14px rgba(31,59,42,.10)' : 'none',
                  }}
                >
                  {got ? <StickerFace sticker={s} /> : <div style={{ width: 54, height: 54 }} />}
                  <div style={{ fontSize: 13, fontWeight: 900 }}>{got ? stickerLabel(s, notation) : '?'}</div>
                </div>
              );
            })}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#FFFDF6', borderRadius: 18, padding: 12 }}>
          <div style={{ width: 44, height: 44, flexShrink: 0, borderRadius: 12, background: '#FFC940', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1F3B2A" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="4" y="9" width="16" height="11" rx="2" />
              <path d="M12 9v11M4 13h16M12 9c-2-4-6-4-6-1s6 1 6 1zm0 0c2-4 6-4 6-1s-6 1-6 1z" />
            </svg>
          </div>
          <div style={{ fontSize: 16, fontWeight: 800, lineHeight: 1.25 }}>
            {next ? (
              <>
                {tn('book.more', next.starsNeeded)} <b>{t(`mode.${next.mode}`)}</b>
              </>
            ) : (
              t('book.allOpen')
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
