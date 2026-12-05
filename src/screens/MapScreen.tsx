import { useEffect, useRef, useState } from 'react';
import { LANG_FLAG, t, tn, type Lang } from '../i18n';
import { AnimalAvatar, Butterfly, Firefly } from '../characters';
import { currentStop, isModeUnlocked, JOURNEY, MODE_ORDER, pendingUnlockCelebrations, SIGNPOSTS } from '../core/journey';
import { pitch, type Pitch } from '../core/notes';
import type { ModeId } from '../core/types';
import { audio } from '../audio';
import { useFx } from '../fx';
import { useNav } from '../state/nav';
import { useGameStore } from '../state/store';
import { CtaButton, PillToggle } from '../ui';
import { MAP_POINTS, mapFit, mapWindow, stopKind, type StopKind } from './mapLayout';
import { useBox } from './useBox';
import './screens.css';

// Kids switch between their two languages from the map; English stays in grown-up settings.
const KID_LANGS: readonly Lang[] = ['he', 'fr'];

const SIGNPOST_SAY: Partial<Record<ModeId, string>> = {
  findKey: 'say.feedLeo',
  readStaff: 'say.feedKiki',
  echo: 'say.kikiWillSing',
  chordPicnic: 'say.picnicTime',
};

const PATH_D =
  'M72 706 C200 704 300 690 290 640 C280 580 90 590 100 520 C110 450 300 470 290 400 C280 330 100 350 110 280 C120 220 260 230 260 180';
// JMap stop tones: C4 up the C major scale.
const SCALE: readonly Pitch[] = [pitch('C', 4), pitch('D', 4), pitch('E', 4), pitch('F', 4), pitch('G', 4), pitch('A', 4), pitch('B', 4), pitch('C', 5), pitch('D', 5), pitch('E', 5)];
const SIGNPOST_POS = [
  { x: 16, y: 620, tilt: '-3deg', delay: '0s' },
  { x: 206, y: 524, tilt: '2deg', delay: '-0.8s' },
  { x: 16, y: 400, tilt: '-2deg', delay: '-1.6s' },
  { x: 24, y: 150, tilt: '3deg', delay: '-2.4s' },
];
const FIREFLIES = [
  { x: 330, y: 610, d: 2.2 }, { x: 40, y: 560, d: 3 }, { x: 210, y: 760, d: 2.6 }, { x: 350, y: 300, d: 3.4 }, { x: 180, y: 120, d: 2.8 },
];
const STOP_STYLE: Record<StopKind, { bg: string; edge: string }> = {
  done: { bg: '#FFC940', edge: '#C78A10' },
  current: { bg: '#FF8A3D', edge: '#C25A16' },
  locked: { bg: '#E2D6B4', edge: '#BFAF86' },
};
const PAPER_SHADOW = '0 3px 0 rgba(31,59,42,.18), 0 10px 18px rgba(31,59,42,.10)';

// Session memory of the "play now" stop, so coming back from a finished level celebrates the newly opened stop.
let lastSeenCurrent: number | null | undefined;

export function MapScreen() {
  const fx = useFx();
  const go = useNav((s) => s.go);
  const progress = useGameStore((s) => s.progress);
  const lang = useGameStore((s) => s.settings.lang);
  const { setSetting, markUnlockCelebrated } = useGameStore((s) => s.actions);
  const [rootRef, box] = useBox<HTMLDivElement>();
  const fit = mapFit(box.w, box.h);

  const current = currentStop(progress);
  const visible = mapWindow(current);
  const [tap, setTap] = useState<{ i: number; n: number } | null>(null);
  const [animalTap, setAnimalTap] = useState<{ k: number; n: number } | null>(null);
  const [hiddenSigns, setHiddenSigns] = useState<ModeId[]>(() =>
    pendingUnlockCelebrations(progress).filter((m) => SIGNPOSTS.some((sp) => sp.mode === m)),
  );
  const [walking, setWalking] = useState<ModeId[]>([]);
  const [popStop, setPopStop] = useState<number | null>(null);
  const stopEls = useRef(new Map<number, HTMLElement>());
  const signEls = useRef(new Map<ModeId, HTMLElement>());

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (ms: number, f: () => void) => timers.push(setTimeout(f, ms));
    const centerOf = (el: HTMLElement | undefined) => {
      const r = el?.getBoundingClientRect();
      return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined;
    };
    const state = useGameStore.getState();
    const cur = currentStop(state.progress);
    const pending = pendingUnlockCelebrations(state.progress);
    const newStop = lastSeenCurrent !== undefined && cur !== null && (lastSeenCurrent === null || cur > lastSeenCurrent) ? cur : null;
    let t = 700;
    if (newStop !== null) {
      later(t, () => {
        setPopStop(newStop);
        fx.emit('levelUnlock', { at: centerOf(stopEls.current.get(newStop)) });
      });
      t += 900;
    }
    for (const m of MODE_ORDER.filter((x) => pending.includes(x))) {
      const sign = SIGNPOSTS.find((sp) => sp.mode === m);
      later(t, () => {
        if (sign) {
          setHiddenSigns((h) => h.filter((x) => x !== m));
          setWalking((w) => [...w, m]);
          fx.emit('animalUnlock', { animal: sign.animal, at: centerOf(signEls.current.get(m)) });
        }
        markUnlockCelebrated(m);
      });
      if (sign) t += 1300;
    }
    later(0, () => {
      lastSeenCurrent = cur;
    });
    return () => timers.forEach((id) => clearTimeout(id));
    // Celebrations are decided once per visit, from the progress the kid came back with.
  }, []);

  const startStop = (i: number) => {
    const stop = JOURNEY[i];
    if (stop) go({ name: 'play', mode: stop.mode, level: stop.level });
  };

  const tapStop = (i: number, k: number, kind: StopKind) => {
    setTap((t) => ({ i, n: (t?.n ?? 0) + 1 }));
    if (kind === 'locked') {
      fx.emit('lockedTap');
      return;
    }
    fx.emit('keyTap', { pitch: SCALE[k] });
    setTimeout(() => startStop(i), 380);
  };

  const ctaIndex = current ?? JOURNEY.length - 1;
  const stickers = progress.stickers.length;

  return (
    <div
      ref={rootRef}
      style={{ position: 'relative', width: '100%', height: '100%', background: '#F4EEDC', fontFamily: "'Nunito', 'Rubik', system-ui, sans-serif", color: '#1F3B2A', overflow: 'hidden' }}
    >
      <svg aria-hidden="true" viewBox="0 0 390 844" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        <path d="M-20 0 H410 V150 C320 190 250 120 170 160 C90 200 40 150 -20 190 Z" fill="#CFE8B8" />
        <path d="M-20 844 V560 C60 520 120 600 200 560 C280 520 330 580 410 540 V844 Z" fill="#8CC77A" />
        <path d="M-20 844 V690 C80 650 150 720 230 680 C300 650 350 700 410 680 V844 Z" fill="#4E9A5E" />
        <g fill="#2F6B45">
          <g className="amb" style={{ transformOrigin: '0px 265px', animation: 'shell-map-sway 5s ease-in-out infinite' }}><path d="M0 260 C30 230 70 230 90 250 C60 270 30 275 0 260 Z" /></g>
          <g className="amb" style={{ transformOrigin: '0px 300px', animation: 'shell-map-sway 6s ease-in-out -1s infinite' }}><path d="M0 300 C25 280 55 285 70 300 C45 315 20 315 0 300 Z" /></g>
          <g className="amb" style={{ transformOrigin: '390px 380px', animation: 'shell-map-sway 5.5s ease-in-out -2s infinite' }}><path d="M390 380 C360 350 320 350 300 370 C330 390 360 395 390 380 Z" /></g>
          <g className="amb" style={{ transformOrigin: '390px 420px', animation: 'shell-map-sway 4.8s ease-in-out -3s infinite' }}><path d="M390 420 C365 400 335 405 320 420 C345 435 370 435 390 420 Z" /></g>
        </g>
      </svg>

      <div
        data-testid="map-board"
        style={{ position: 'absolute', left: 0, top: 0, width: 390, height: 844, transformOrigin: '0 0', transform: `translate(${fit.x}px, ${fit.y}px) scale(${fit.s})` }}
      >
        <svg aria-hidden="true" width="390" height="844" viewBox="0 0 390 844" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <path d={PATH_D} fill="none" stroke="#FFFDF6" strokeWidth={22} strokeLinecap="round" />
          <path className="amb" d={PATH_D} fill="none" stroke="#E2D6B4" strokeWidth={4} strokeDasharray="1 12" strokeLinecap="round" style={{ animation: 'shell-map-dash 1.4s linear infinite' }} />
        </svg>

        <Butterfly path="map1" style={{ left: 120, top: 230 }} />
        <Butterfly path="map2" color="#9B5DE5" wing={9} flap={0.28} style={{ left: 300, top: 560 }} />
        {FIREFLIES.map((f) => (
          <Firefly key={`${f.x}-${f.y}`} duration={f.d} style={{ left: f.x, top: f.y }} />
        ))}

        {visible.map((i, k) => {
          const [x, y] = MAP_POINTS[k]!;
          const kind = stopKind(i, current);
          const cur = kind === 'current';
          const size = cur ? 60 : 46;
          const hit = tap?.i === i;
          const { bg, edge } = STOP_STYLE[kind];
          const label = kind === 'done' ? `Level ${i + 1}, done` : cur ? `Level ${i + 1}, play now` : `Level ${i + 1}, locked`;
          return (
            <div
              key={i}
              ref={(el) => {
                if (el) stopEls.current.set(i, el);
                else stopEls.current.delete(i);
              }}
              style={{
                position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size,
                animation: popStop === i ? 'shell-map-unlock .52s cubic-bezier(.3,1.6,.5,1) both' : `shell-map-in .4s cubic-bezier(.3,1.5,.5,1) ${(k * 0.06).toFixed(2)}s both`,
              }}
            >
              {cur && (
                <>
                  <div className="amb" aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '4px solid #FF8A3D', boxSizing: 'border-box', animation: 'shell-map-ring 1.6s ease-out infinite' }} />
                  <div className="amb" aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '4px solid #FF8A3D', boxSizing: 'border-box', animation: 'shell-map-ring 1.6s ease-out .8s infinite' }} />
                </>
              )}
              <div className={cur ? 'amb' : undefined} style={{ width: '100%', height: '100%', animation: cur ? 'shell-map-bob 1.6s ease-in-out infinite' : 'none' }}>
                <button
                  key={hit ? tap.n : 0}
                  type="button"
                  className="ui-btn"
                  aria-label={label}
                  data-stop={kind}
                  onClick={() => tapStop(i, k, kind)}
                  style={{
                    font: 'inherit', position: 'relative', width: '100%', height: '100%', padding: 0, borderRadius: '50%', background: bg, color: '#1F3B2A',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 18,
                    boxShadow: `0 4px 0 ${edge}, 0 10px 16px rgba(31,59,42,.15)`, border: '3px solid #FFFDF6', transformOrigin: '50% 100%',
                    animation: hit ? (kind === 'locked' ? 'shell-map-wobble .4s ease both' : 'shell-map-boing .45s cubic-bezier(.3,.7,.4,1) both') : 'none',
                  }}
                >
                  <span className="shell-hit" aria-hidden="true" />
                  {kind === 'done' ? '★' : String(i + 1)}
                </button>
              </div>
              <div
                key={hit ? `f${tap.n}` : 'f'}
                aria-hidden="true"
                style={{
                  position: 'absolute', left: '50%', top: -14, fontSize: 20, fontWeight: 900, color: '#C25A16', opacity: 0, pointerEvents: 'none',
                  animation: hit && kind !== 'locked' ? 'shell-map-float .9s ease-out both' : 'none',
                }}
              >
                ♪
              </div>
            </div>
          );
        })}

        {SIGNPOSTS.map((sp, k) => {
          const pos = SIGNPOST_POS[k]!;
          const unlocked = isModeUnlocked(progress, sp.mode);
          const hidden = hiddenSigns.includes(sp.mode);
          const boing = animalTap?.k === k;
          return (
            <div key={sp.animal} className="amb" style={{ position: 'absolute', left: pos.x, top: pos.y, animation: `shell-map-bob 3.2s ease-in-out ${pos.delay} infinite`, opacity: hidden ? 0 : 1 }}>
              <div
                ref={(el) => {
                  if (el) signEls.current.set(sp.mode, el);
                }}
                style={{ animation: walking.includes(sp.mode) ? 'shell-map-walkon 1.1s cubic-bezier(.3,1.2,.5,1) both' : undefined }}
              >
                <button
                  type="button"
                  className="ui-btn"
                  aria-label={`${t(`name.${sp.animal}`)}: ${t(`skill.${sp.mode}`)}`}
                  data-locked={unlocked ? undefined : ''}
                  onClick={() => {
                    fx.emit('characterTap', { animal: sp.animal });
                    const say = SIGNPOST_SAY[sp.mode];
                    if (say) audio.voice(say);
                    setAnimalTap((a) => ({ k, n: (a?.n ?? 0) + 1 }));
                  }}
                  style={{
                    font: 'inherit', display: 'flex', alignItems: 'center', gap: 8, background: '#FFFDF6', border: 0, borderRadius: 18,
                    padding: '6px 12px 6px 6px', color: '#1F3B2A', textAlign: 'left', boxShadow: PAPER_SHADOW, transform: `rotate(${pos.tilt})`,
                    opacity: unlocked ? 1 : 0.6,
                  }}
                >
                  <div
                    key={boing ? animalTap.n : 0}
                    style={{ transformOrigin: '50% 100%', animation: boing ? 'shell-map-boing .45s cubic-bezier(.3,.7,.4,1) both' : 'none', filter: unlocked ? undefined : 'saturate(.35)' }}
                  >
                    <AnimalAvatar animal={sp.animal} size={40} aria-label={t(`name.${sp.animal}`)} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
                    <div style={{ fontSize: 15, fontWeight: 900 }}>{t(`name.${sp.animal}`)}</div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: '#3E7A4F' }}>{t(`skill.${sp.mode}`)}</div>
                  </div>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ position: 'absolute', top: fit.barTop, left: 16, right: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          className="ui-btn"
          aria-label={t('map.stickerBookAria', { n: stickers })}
          onClick={() => go({ name: 'stickers' })}
          style={{
            font: 'inherit', display: 'flex', alignItems: 'center', gap: 8, background: '#FFFDF6', border: 0, borderRadius: 999, padding: '6px 14px 6px 8px',
            position: 'relative', color: '#1F3B2A', fontWeight: 900, fontSize: 18, boxShadow: PAPER_SHADOW, whiteSpace: 'nowrap',
          }}
        >
          <div className="amb" style={{ width: 30, height: 30, animation: 'shell-map-twinkle 2.4s ease-in-out infinite' }}>
            <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
              <path d="M15 2l3.6 7.6 8.2 1-6 5.7 1.6 8.2L15 20.4 7.6 24.5l1.6-8.2-6-5.7 8.2-1z" fill="#FFC940" stroke="#C78A10" strokeWidth={1.5} strokeLinejoin="round" />
            </svg>
          </div>
          <span aria-hidden="true" style={{ position: 'absolute', inset: '-3px 0' }} />
          {tn('map.stickers', stickers)}
        </button>
        <PillToggle
          compact
          ariaLabel={t('lang.pick')}
          value={lang}
          options={KID_LANGS.map((l) => ({ value: l, label: <span style={{ fontSize: 22, lineHeight: 1 }}>{LANG_FLAG[l]}</span> }))}
          onChange={(v) => {
            if (v === lang) return;
            setSetting('lang', v);
            fx.emit('toggle');
          }}
          style={{ flexShrink: 0 }}
        />
      </div>

      <button
        type="button"
        className="ui-btn"
        aria-label={t('map.settingsAria')}
        onClick={() => go({ name: 'settings' })}
        style={{
          position: 'absolute', right: 8, bottom: fit.ctaBottom + 75 + 4, width: 48, height: 48, border: 0, padding: 0, background: 'transparent',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        <span style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(255,253,246,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <GearIcon />
        </span>
      </button>

      <CtaButton
        size="xl"
        icon="play"
        breathing
        onClick={() => startStop(ctaIndex)}
        style={{ position: 'absolute', left: 20, right: 20, bottom: fit.ctaBottom }}
      >
        {t('map.playLevel', { n: ctaIndex + 1 })}
      </CtaButton>
    </div>
  );
}

function GearIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2F6B45" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  );
}
