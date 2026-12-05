import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { audio, type SfxName } from '../../audio';
import { fx, LeafWipe, useReducedMotion } from '../../fx';
import { setReduceMotionSetting, useFxSettings } from '../../fx/settings';
import type { GameEvent, FxPayload } from '../../fx';
import '../../fx/fxkit.css';

// Living port of design/project/FXKit.dc.html (880×844). Cards fire the real fx.emit.

type CardKey = 'press' | 'ok' | 'no' | 'feed' | 'hop' | 'star' | 'unlock' | 'idle' | 'party';
type Rect = { x: number; y: number };

const ink = '#1F3B2A';
const centerOf = (el: Element | null): Rect => {
  const r = el?.getBoundingClientRect();
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: 0, y: 0 };
};
const pointIn = (el: Element | null, px: number, py: number): Rect => {
  const r = el?.getBoundingClientRect();
  return r ? { x: r.left + r.width * px, y: r.top + r.height * py } : { x: 0, y: 0 };
};

const CARDS: { key: CardKey; name: string; tag: string; tagBg: string; spec: string }[] = [
  { key: 'press', name: 'Tap a key', tag: 'every tap', tagBg: '#E2D6B4', spec: 'Down 90 ms, up 180 ms · real piano note · key lights in its color' },
  { key: 'ok', name: 'Right note!', tag: 'correct', tagBg: '#CFE8B8', spec: 'Pop 240 ms (back-out) · 10-spark burst · note + sparkle chime' },
  { key: 'no', name: 'Not quite', tag: 'try again', tagBg: '#FFE9A8', spec: 'Wobble 420 ms · soft “hmm?” · right key glows after 3rd miss' },
  { key: 'feed', name: 'Feed', tag: 'reward beat', tagBg: '#CFE8B8', spec: 'Chomp ×2 · 8 crumbs · animal says “yum!” (voice clip)' },
  { key: 'hop', name: 'Hop', tag: 'melody', tagBg: '#CFE8B8', spec: 'Squash 1.25 → stretch 1.15 · 520 ms · boing + splash ring' },
  { key: 'star', name: 'Star earned', tag: 'progress', tagBg: '#FFE9A8', spec: 'Star flies to the next dot (700 ms arc) · ding, pitch rises per dot' },
  { key: 'unlock', name: 'Unlock', tag: 'map', tagBg: '#FFE9A8', spec: 'Lock wobbles, bursts, new animal pops in · pop + mini fanfare' },
  { key: 'idle', name: 'Always alive', tag: 'idle loop', tagBg: '#E2D6B4', spec: 'Breathe 3 s · blink 4 s · tap = chirp + notes float up' },
  { key: 'party', name: 'Party!', tag: 'session end', tagBg: '#FFD6C2', spec: '22 paper confetti · 1.1–1.8 s fall · fanfare (once per session)' },
];

const TIMING = [
  ['Key down / up', '90 / 180 ms'], ['Pop in', '240 ms'], ['Wobble', '420 ms'], ['Hop', '520 ms'],
  ['Star fly', '700 ms'], ['Screen change', '360 ms'], ['Party', '1.6 s'],
];
const EASES = [
  { n: 'Snappy', d: 'M6 34 C 14 8, 22 6, 50 6' },
  { n: 'Bouncy', d: 'M6 34 C 18 -6, 30 -2, 36 10 S 46 6, 50 6' },
  { n: 'Gentle', d: 'M6 34 C 26 34, 30 6, 50 6' },
];
const SOUNDS: { n: string; k: SfxName | 'piano'; bg: string }[] = [
  { n: 'Piano', k: 'piano', bg: '#CFE8B8' }, { n: 'Sparkle', k: 'sparkle', bg: '#FFE9A8' }, { n: 'Hmm?', k: 'hmm', bg: '#F4EEDC' },
  { n: 'Chomp', k: 'chomp', bg: '#FFD6C2' }, { n: 'Hop', k: 'hop', bg: '#CFE8B8' }, { n: 'Splash', k: 'splash', bg: '#D6EEF8' },
  { n: 'Ding', k: 'ding', bg: '#FFE9A8' }, { n: 'Pop', k: 'pop', bg: '#F4EEDC' }, { n: 'Chirp', k: 'call.parrot', bg: '#FFD6C2' },
  { n: 'Whoosh', k: 'whoosh', bg: '#D6EEF8' }, { n: 'Fanfare', k: 'fanfare', bg: '#FFE9A8' },
];
const HOUSE_RULES = [
  'Answer every tap in under 50 ms.',
  'Wrong = wobble + soft “hmm?”. Never red, never a buzzer.',
  'Small joy per note, big party only when a session ends.',
  'Reduce motion: loops stop, pops become fades.',
  'Music ducks under the voice. Nothing flashes more than 3×/s.',
];

const keyStyle = (w: number, extra: CSSProperties = {}): CSSProperties => ({
  width: w, height: 90, background: '#FFFDF6', border: `2.5px solid ${ink}`, borderRadius: '0 0 10px 10px', boxSizing: 'border-box', ...extra,
});
const panel: CSSProperties = { background: '#FFFDF6', borderRadius: 22, padding: 14, boxShadow: '0 4px 0 rgba(31,59,42,.15)', display: 'flex', flexDirection: 'column' };

export default function FxKit() {
  const reduced = useReducedMotion();
  const settings = useFxSettings();
  const [n, setN] = useState<Record<CardKey, number>>({ press: 0, ok: 0, no: 0, feed: 0, hop: 0, star: 0, unlock: 0, idle: 0, party: 0 });
  const [lit, setLit] = useState(false);
  const [starAway, setStarAway] = useState(false);
  const litTimer = useRef(0);
  const starTimer = useRef(0);
  const refs = {
    ok: useRef<HTMLDivElement>(null), feed: useRef<HTMLDivElement>(null), hop: useRef<HTMLDivElement>(null),
    star: useRef<HTMLDivElement>(null), slot: useRef<HTMLDivElement>(null), unlock: useRef<HTMLDivElement>(null), idle: useRef<HTMLDivElement>(null),
  };

  const fire = (k: CardKey) => setN((s) => ({ ...s, [k]: s[k] + 1 }));
  // Reduced motion: every one-shot becomes a 150 ms fade, delays kept so sequencing still reads.
  const a = (k: CardKey, spec: string, delay = '') => (n[k] ? (reduced ? `fxk-fade .15s ease ${delay} both` : spec) : 'none');
  const emit = (e: GameEvent, p?: FxPayload) => fx.emit(e, p);

  const go: Record<CardKey, () => void> = {
    press: () => {
      fire('press');
      setLit(true);
      clearTimeout(litTimer.current);
      litTimer.current = window.setTimeout(() => setLit(false), 380);
      emit('keyTap', { pitch: 'E4', color: '#FFD23F' });
    },
    ok: () => {
      fire('ok');
      emit('correct', { pitch: 'G4', color: '#2EC4B6', at: centerOf(refs.ok.current) });
    },
    no: () => {
      fire('no');
      emit('wrong', { pitch: 'D4' });
    },
    feed: () => {
      fire('feed');
      emit('feed', { at: pointIn(refs.feed.current, 0.5, 0.62), animal: 'lion' });
    },
    hop: () => {
      fire('hop');
      emit('hop', { at: centerOf(refs.hop.current) });
    },
    star: () => {
      fire('star');
      setStarAway(true);
      clearTimeout(starTimer.current);
      starTimer.current = window.setTimeout(() => setStarAway(false), 1100);
      emit('starEarned', { at: centerOf(refs.star.current), target: centerOf(refs.slot.current), step: 1 });
    },
    unlock: () => {
      fire('unlock');
      emit('levelUnlock', { at: centerOf(refs.unlock.current), color: '#FFC940' });
    },
    idle: () => {
      fire('idle');
      emit('characterTap', { at: pointIn(refs.idle.current, 0.68, 0.4), animal: 'parrot' });
    },
    party: () => {
      fire('party');
      emit('sessionEnd');
    },
  };

  const stage: Record<CardKey, ReactNode> = {
    press: (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', gap: 4, paddingTop: 6 }}>
        <div style={keyStyle(38)} />
        <div
          key={n.press}
          style={keyStyle(42, {
            background: lit ? '#FFD23F' : '#FFFDF6', transition: 'background .35s ease', boxShadow: 'inset 0 -6px 0 rgba(31,59,42,.12)',
            animation: a('press', 'fxk-press .27s cubic-bezier(.2,.8,.3,1) both'), transformOrigin: 'top center',
          })}
        />
        <div style={keyStyle(38)} />
      </div>
    ),
    ok: (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div ref={refs.ok} style={{ width: 46, height: 34, borderRadius: '50%', background: n.ok ? '#2EC4B6' : ink, border: `3px solid ${ink}`, boxSizing: 'border-box', transform: 'rotate(-20deg)', transition: 'background .2s ease' }}>
          <div key={n.ok} style={{ width: '100%', height: '100%', borderRadius: '50%', animation: a('ok', 'fxk-pop .24s cubic-bezier(.3,1.6,.5,1) both') }} />
        </div>
      </div>
    ),
    no: (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', gap: 4, paddingTop: 6 }}>
        <div key={n.no} style={keyStyle(40, { animation: a('no', 'fxk-wobble .42s ease both'), transformOrigin: 'top center' })} />
        <div style={keyStyle(40, { boxShadow: n.no ? 'inset 0 -12px 0 #2EC4B6' : 'none', transition: 'box-shadow .4s ease .3s' })} />
      </div>
    ),
    feed: (
      <div ref={refs.feed} style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 84, height: 84, borderRadius: '50%', background: '#E08A1E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="amb" style={{ width: 64, height: 64, borderRadius: '50%', background: '#FFB547', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, animation: 'fxk-breathe 3s ease-in-out infinite' }}>
            <div style={{ display: 'flex', gap: 14 }}>
              <div className="amb" style={{ width: 8, height: 8, borderRadius: '50%', background: ink, animation: 'fxk-blink 4s infinite' }} />
              <div className="amb" style={{ width: 8, height: 8, borderRadius: '50%', background: ink, animation: 'fxk-blink 4s infinite' }} />
            </div>
            <div key={n.feed} style={{ width: 20, height: 14, background: '#7A2E1A', borderRadius: '0 0 10px 10px', transformOrigin: 'top center', animation: reduced ? 'none' : a('feed', 'fxk-chomp .45s ease both') }} />
          </div>
        </div>
      </div>
    ),
    hop: (
      <div style={{ position: 'absolute', inset: 0, background: '#6EC6E8' }}>
        <div ref={refs.hop} style={{ position: 'absolute', left: '50%', bottom: 12, width: 64, height: 22, marginLeft: -32, borderRadius: '50%', background: '#4E9A5E', boxShadow: '0 4px 0 rgba(31,59,42,.25)' }} />
        <div key={n.hop} style={{ position: 'absolute', left: '50%', bottom: 24, width: 44, height: 36, marginLeft: -22, transformOrigin: 'bottom center', animation: reduced ? 'none' : a('hop', 'fxk-squash .52s cubic-bezier(.3,.7,.4,1) both') }}>
          <svg width="44" height="36" viewBox="0 0 44 36" aria-hidden="true"><ellipse cx="22" cy="24" rx="20" ry="12" fill="#3DDC84" /><circle cx="12" cy="10" r="8" fill="#3DDC84" /><circle cx="32" cy="10" r="8" fill="#3DDC84" /><circle cx="12" cy="10" r="4" fill="#FFFDF6" /><circle cx="32" cy="10" r="4" fill="#FFFDF6" /><circle cx="13" cy="10" r="2" fill={ink} /><circle cx="33" cy="10" r="2" fill={ink} /><path d="M14 26 C20 30 26 30 30 26" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" /></svg>
        </div>
      </div>
    ),
    star: (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ position: 'absolute', right: 10, top: 10, display: 'flex', gap: 4 }}>
          <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#FF8A3D' }} />
          <div ref={refs.slot} style={{ width: 14, height: 14, borderRadius: '50%', background: n.star ? '#FF8A3D' : '#E2D6B4', transition: 'background .2s ease .62s, transform .3s ease .62s', transform: n.star ? 'scale(1.25)' : 'scale(1)' }} />
          <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#E2D6B4' }} />
        </div>
        <div ref={refs.star} key={`${n.star}-${starAway}`} style={{ opacity: starAway ? 0 : 1, animation: n.star && !starAway ? 'fxk-fade .3s ease both' : 'none' }}>
          <svg width="44" height="44" viewBox="0 0 30 30" aria-hidden="true"><path d="M15 2l3.6 7.6 8.2 1-6 5.7 1.6 8.2L15 20.4 7.6 24.5l1.6-8.2-6-5.7 8.2-1z" fill="#FFC940" stroke="#C78A10" strokeWidth="1.5" strokeLinejoin="round" /></svg>
        </div>
      </div>
    ),
    unlock: (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div ref={refs.unlock} key={`l${n.unlock}`} style={{ position: 'absolute', animation: n.unlock ? (reduced ? 'fxk-fadeout .15s ease .42s both' : 'fxk-wobble .4s ease both, fxk-vanish .3s ease-in .42s both') : 'none' }}>
          <svg width="48" height="56" viewBox="0 0 48 56" aria-hidden="true"><path d="M12 26 V16 a12 12 0 0 1 24 0 V26" fill="none" stroke="#8A7A50" strokeWidth="6" /><rect x="4" y="24" width="40" height="30" rx="8" fill="#BFAF86" /><circle cx="24" cy="38" r="5" fill={ink} /></svg>
        </div>
        <div key={`a${n.unlock}`} style={{ position: 'absolute', opacity: 0, animation: a('unlock', 'fxk-pop .45s cubic-bezier(.3,1.6,.5,1) .55s both', '.55s') }}>
          <div style={{ width: 70, height: 70, borderRadius: '50%', background: '#C79A6B', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, boxShadow: 'inset 0 -6px 0 rgba(0,0,0,.12)' }}>
            <div style={{ width: 9, height: 9, borderRadius: '50%', background: ink }} />
            <div style={{ width: 9, height: 9, borderRadius: '50%', background: ink }} />
          </div>
        </div>
      </div>
    ),
    idle: (
      <div ref={refs.idle} style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
        <div key={n.idle} style={{ animation: reduced ? 'none' : a('idle', 'fxk-chirp .45s ease both'), transformOrigin: 'bottom center' }}>
          <div className="amb" style={{ animation: 'fxk-breathe 3s ease-in-out infinite', transformOrigin: 'bottom center' }}>
            <svg width="84" height="96" viewBox="0 0 110 120" aria-hidden="true">
              <path d="M20 112 C30 70 30 40 55 30 C82 22 98 46 92 76 C88 98 70 112 20 112 Z" fill="#FF6B6B" />
              <path d="M40 112 C48 86 62 76 78 80 C72 98 62 108 40 112 Z" fill="#4D96FF" />
              <circle cx="70" cy="48" r="11" fill="#FFFDF6" />
              <circle className="amb" cx="72" cy="48" r="5" fill={ink} style={{ transformBox: 'fill-box', transformOrigin: 'center', animation: 'fxk-blink 4s infinite' }} />
              <path d="M86 52 C100 50 106 62 98 72 C94 64 90 60 84 60 Z" fill="#FF8A3D" />
              <path d="M46 30 C44 16 52 8 60 6 C58 16 58 22 56 30 Z" fill="#3DDC84" />
            </svg>
          </div>
        </div>
      </div>
    ),
    party: (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div key={n.party} style={{ fontSize: 26, fontWeight: 900, animation: a('party', 'fxk-pop .4s cubic-bezier(.3,1.6,.5,1) .1s both', '.1s') }}>Yay!</div>
      </div>
    ),
  };

  const board = (
    <div style={{ width: 880, height: 844, boxSizing: 'border-box', background: '#F4EEDC', fontFamily: "'Nunito', 'Rubik', system-ui, sans-serif", color: ink, position: 'relative', overflow: 'hidden', padding: 32, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <svg aria-hidden="true" width="260" height="200" viewBox="0 0 260 200" style={{ position: 'absolute', right: -20, top: -20 }}>
        <path d="M260 0 V170 C200 190 150 130 110 110 C70 90 40 60 30 0 Z" fill="#CFE8B8" />
        <g className="amb" style={{ transformOrigin: '230px 20px', animation: 'fxk-sway 5s ease-in-out infinite' }}>
          <path d="M230 20 C200 60 190 100 200 140 C230 110 240 70 230 20 Z" fill="#8CC77A" />
          <path d="M230 20 C215 70 205 95 200 140" stroke="#4E9A5E" strokeWidth="3" fill="none" />
        </g>
      </svg>

      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 560 }}>
        <div style={{ fontSize: 14, fontWeight: 900, letterSpacing: '.08em', textTransform: 'uppercase', color: '#3E7A4F' }}>Paper Jungle · feel</div>
        <div style={{ fontSize: 34, fontWeight: 900, lineHeight: 1.05 }}>Motion &amp; sound kit</div>
        <div style={{ fontSize: 16, fontWeight: 700, color: '#2F5A3C' }}>Every tap answers with a picture, a sound and (on Android) a tiny buzz. Tap a card to feel it.</div>
      </div>

      <div style={{ display: 'flex', gap: 20, flex: 1, minHeight: 0, position: 'relative' }}>
        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gridTemplateRows: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
          {CARDS.map((c) => (
            <button
              key={c.key}
              className="fxk-btn"
              onClick={go[c.key]}
              aria-label={`Play effect: ${c.name}`}
              style={{ font: 'inherit', textAlign: 'left', border: 0, background: '#FFFDF6', borderRadius: 22, padding: '12px 12px 10px', boxShadow: '0 4px 0 rgba(31,59,42,.15), 0 12px 22px rgba(31,59,42,.08)', display: 'flex', flexDirection: 'column', gap: 4, color: ink, minHeight: 0, overflow: 'hidden' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <div style={{ fontSize: 16, fontWeight: 900 }}>{c.name}</div>
                <div style={{ fontSize: 12, fontWeight: 900, background: c.tagBg, borderRadius: 999, padding: '2px 8px' }}>{c.tag}</div>
              </div>
              <div style={{ position: 'relative', flex: 1, minHeight: 104, borderRadius: 16, background: '#F4EEDC', overflow: 'hidden', alignSelf: 'stretch' }}>{stage[c.key]}</div>
              <div style={{ fontSize: 13, fontWeight: 800, color: '#3E7A4F', lineHeight: 1.2 }}>{c.spec}</div>
            </button>
          ))}
        </div>

        <div style={{ width: 270, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ ...panel, gap: 6 }}>
            <div style={{ fontSize: 16, fontWeight: 900 }}>Timing</div>
            {TIMING.map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 800 }}>
                <span>{k}</span>
                <span style={{ color: '#3E7A4F' }}>{v}</span>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              {EASES.map((e) => (
                <div key={e.n} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                  <svg width="56" height="40" viewBox="0 0 56 40" aria-hidden="true"><rect x="0.5" y="0.5" width="55" height="39" rx="8" fill="#F4EEDC" /><path d={e.d} fill="none" stroke="#FF8A3D" strokeWidth="3" strokeLinecap="round" /></svg>
                  <div style={{ fontSize: 12, fontWeight: 900 }}>{e.n}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ ...panel, gap: 8 }}>
            <div style={{ fontSize: 16, fontWeight: 900 }}>Sound palette</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {SOUNDS.map((s) => (
                <button
                  key={s.n}
                  className="fxk-btn"
                  onClick={() => (s.k === 'piano' ? audio.playNote('C4') : audio.sfx(s.k))}
                  style={{ font: 'inherit', display: 'flex', alignItems: 'center', gap: 4, minHeight: 36, padding: '0 10px 0 8px', border: 0, borderRadius: 999, background: s.bg, color: ink, fontSize: 13, fontWeight: 900, boxShadow: '0 2px 0 rgba(31,59,42,.18)' }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill={ink} aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>
                  {s.n}
                </button>
              ))}
            </div>
          </div>

          <div style={{ background: '#2F6B45', color: '#FFFDF6', borderRadius: 22, padding: 14, boxShadow: '0 4px 0 #1F4A30', display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 900 }}>House rules</div>
            {HOUSE_RULES.map((r) => (
              <div key={r} style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.35, color: '#EAF6E4' }}>{r}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(
    <div
      onPointerDown={() => void audio.unlock()}
      style={{ position: 'fixed', inset: 0, overflow: 'auto', background: '#F4EEDC', zIndex: 10, color: ink }}
    >
      {board}
      <Controls reduced={reduced} setting={settings.reduceMotion} />
      <WipeDemo />
    </div>,
    document.body,
  );
}

function Controls({ reduced, setting }: { reduced: boolean; setting: boolean | null }) {
  const opts: [string, boolean | null][] = [['OS', null], ['On', true], ['Off', false]];
  return (
    <div style={{ width: 880, padding: '12px 32px 32px', boxSizing: 'border-box', fontFamily: "'Nunito', 'Rubik', system-ui, sans-serif", fontWeight: 800, fontSize: 14, display: 'flex', gap: 8, alignItems: 'center' }}>
      <span>Reduce motion ({reduced ? 'active' : 'off'}):</span>
      {opts.map(([label, v]) => (
        <button key={label} className="fxk-btn" onClick={() => setReduceMotionSetting(v)} style={{ minHeight: 48, padding: '0 16px', border: 0, borderRadius: 999, fontWeight: 900, background: setting === v ? '#CFE8B8' : '#FFFDF6', boxShadow: '0 2px 0 rgba(31,59,42,.18)' }}>
          {label}
        </button>
      ))}
    </div>
  );
}


function WipeDemo() {
  const [screen, setScreen] = useState(0);
  const bg = ['#CFE8B8', '#FFE9A8'];
  return (
    <div style={{ padding: '0 32px 48px', fontFamily: "'Nunito', 'Rubik', system-ui, sans-serif" }}>
      <button data-testid="wipe" className="fxk-btn" onClick={() => setScreen((s) => 1 - s)} style={{ minHeight: 48, padding: '0 16px', border: 0, borderRadius: 999, fontWeight: 900, background: '#FFFDF6', boxShadow: '0 2px 0 rgba(31,59,42,.18)', marginBottom: 12 }}>
        Leaf wipe →
      </button>
      <div data-testid="wipe-stage" style={{ width: 390, height: 420, borderRadius: 22, overflow: 'hidden', position: 'relative' }}>
        <LeafWipe routeKey={String(screen)}>
          <div style={{ position: 'absolute', inset: 0, background: bg[screen], display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34, fontWeight: 900 }}>
            Screen {screen + 1}
          </div>
        </LeafWipe>
      </div>
    </div>
  );
}
