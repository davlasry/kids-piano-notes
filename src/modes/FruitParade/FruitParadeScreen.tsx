import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useSayOnMount } from '../../audio/useSay';
import { t } from '../../i18n';
import { createPortal } from 'react-dom';
import type { ModeScreenProps } from '../types';
import { CARD_SHADOW, Keyboard, ScreenHeader, Stage, Staff, STAFF_PRESETS, ledgerYs, staffY } from '../../ui';
import { Momo, type CharacterState } from '../../characters';
import { useFx } from '../../fx';
import { getLevel } from '../../core/levels';
import { makeRounds } from '../../core/rounds';
import { noteOf, type Pitch } from '../../core/notes';
import { useGameStore } from '../../state/store';
import { useNav } from '../../state/nav';
import { centerOf, FitBox, svgPointToClient, useShortScreen } from '../FrogBridge/fit';
import { createParade, fruitInZone, isDone, step, tap, STREAK_FOR_SPEEDUP, type Fruit, type FruitKind, type Parade } from './parade';
import './fruitParade.css';

const CARD_W = 358;
const CARD_H = 250;
const INK = '#1F3B2A';
const FRAME_CAP_MS = 50;
const END_DELAY_MS = 900;

/** Fruit art drawn above a note head at (0, y), from the JRain board. */
function FruitArt({ kind, y }: { kind: FruitKind; y: number }) {
  if (kind === 'apple')
    return (
      <>
        <circle cx={0} cy={y - 24} r={11} fill="#FF5A5F" />
        <path d={`M0 ${y - 35}c0-5 3-7 7-7`} stroke="#2F6B45" strokeWidth={2.5} fill="none" strokeLinecap="round" />
      </>
    );
  if (kind === 'lemon')
    return (
      <path
        d={`M-12 ${y - 24} C-12 ${y - 36} 12 ${y - 36} 12 ${y - 24} C12 ${y - 14} 0 ${y - 10} 0 ${y - 10} C0 ${y - 10} -12 ${y - 14} -12 ${y - 24} Z`}
        fill="#FFC940"
      />
    );
  return (
    <>
      <circle cx={0} cy={y - 26} r={11} fill="#9B5DE5" />
      <circle cx={-8} cy={y - 32} r={7} fill="#9B5DE5" />
    </>
  );
}

/** 24-box fruit icon (counter pill, progress card, flying catch). */
function FruitIcon({ kind, size = 20, style }: { kind: FruitKind; size?: number; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={style}>
      {kind === 'apple' && (
        <>
          <circle cx="12" cy="14" r="8" fill="#FF5A5F" />
          <path d="M12 6c0-3 2-4 4-4" stroke="#2F6B45" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </>
      )}
      {kind === 'lemon' && <path d="M3 10 C3 1 21 1 21 10 C21 17 12 21 12 21 C12 21 3 17 3 10 Z" fill="#FFC940" />}
      {kind === 'grapes' && (
        <>
          <circle cx="13" cy="14" r="8" fill="#9B5DE5" />
          <circle cx="7" cy="8" r="5" fill="#9B5DE5" />
        </>
      )}
    </svg>
  );
}

interface Flyer {
  id: number;
  kind: FruitKind;
  from: { x: number; y: number };
  to: { x: number; y: number };
}

function FlyingFruit({ f, onDone }: { f: Flyer; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const dx = f.to.x - f.from.x;
    const dy = f.to.y - f.from.y;
    const a = el?.animate?.(
      [
        { transform: 'translate(0,0) scale(1.3)', opacity: 1 },
        {
          transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 40}px) scale(1.5)`,
          opacity: 1,
          offset: 0.35,
        },
        { transform: `translate(${dx}px, ${dy}px) scale(.8)`, opacity: 1 },
      ],
      { duration: 600, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' },
    );
    if (!a) {
      onDone();
      return;
    }
    a.onfinish = onDone;
    return () => a.cancel();
  }, []);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      style={{
        position: 'fixed',
        left: f.from.x - 12,
        top: f.from.y - 12,
        width: 24,
        height: 24,
        pointerEvents: 'none',
        zIndex: 50,
      }}
    >
      <FruitIcon kind={f.kind} size={24} />
    </div>
  );
}

export function FruitParadeScreen({ level }: ModeScreenProps) {
  useSayOnMount('say.catchTheFruit');
  const def = getLevel('fruitParade', level);
  const actions = useGameStore((s) => s.actions);
  const go = useNav((s) => s.go);
  const fx = useFx();
  const short = useShortScreen();
  // Easy levels show the note's color and tint its key while it is catchable (board frame); later levels only after a miss.
  const helpers = def.labels !== 'dot' && def.labels !== 'hidden';

  const parade = useRef<Parade | null>(null);
  if (!parade.current) {
    const pitches = makeRounds(def, Date.now()).map((r) => r.prompt as Pitch);
    parade.current = createParade(pitches, def.speed ?? 1);
  }
  const sim = parade.current;

  const [fruits, setFruits] = useState<Fruit[]>(() => [...sim.fruits]);
  const [zoneId, setZoneId] = useState<number | null>(null);
  const [caught, setCaught] = useState(0);
  const [streak, setStreak] = useState(0);
  const [momo, setMomo] = useState<{ state: CharacterState; pulse: number }>({
    state: 'idle',
    pulse: 0,
  });
  const [wobble, setWobble] = useState<{ p: Pitch | null; k: number }>({
    p: null,
    k: 0,
  });
  const [flyers, setFlyers] = useState<Flyer[]>([]);
  const fruitEls = useRef(new Map<number, SVGGElement>());
  const svgRef = useRef<HTMLDivElement>(null);
  const pillIcon = useRef<HTMLSpanElement>(null);
  const ended = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const zoneFruit = fruits.find((f) => f.id === zoneId) ?? null;
  const showHelp = !!zoneFruit && (helpers || zoneFruit.missed);
  const tint = showHelp ? zoneFruit.pitch : null;

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // rAF loop: fruit positions are written straight to the DOM (transform only); React re-renders only on events.
  useEffect(() => {
    let raf = 0;
    let last: number | null = null;
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden || ended.current) {
        last = null;
        return;
      }
      const dt = last === null ? 0 : Math.min(FRAME_CAP_MS, t - last);
      last = t;
      const missed = step(sim, dt);
      for (const f of sim.fruits) {
        const el = fruitEls.current.get(f.id);
        if (!el) continue;
        const lift = f.rolling ? -Math.abs(Math.sin(f.rolling.t * Math.PI * 2)) * 12 : 0;
        el.setAttribute('transform', `translate(${f.x.toFixed(1)} ${lift.toFixed(1)})`);
      }
      if (missed.length) {
        fx.emit('wrong');
        setMomo((m) => ({ state: 'hmm', pulse: m.pulse + 1 }));
        setStreak(0);
        setFruits([...sim.fruits]);
      }
      const z = fruitInZone(sim)?.id ?? null;
      setZoneId((prev) => (prev === z ? prev : z));
    };
    const onVis = () => {
      last = null;
    };
    document.addEventListener('visibilitychange', onVis);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [sim, fx]);

  const fruitClient = (f: Fruit) => {
    const svg = svgRef.current?.querySelector('svg') ?? null;
    return svgPointToClient(svg, f.x, staffY('treble', f.pitch, 'rain') - 24, CARD_W);
  };

  const onKey = (p: Pitch) => {
    if (ended.current) {
      fx.emit('keyTap', { pitch: p });
      return;
    }
    const r = tap(sim, p);
    if (r.kind === 'free') {
      fx.emit('keyTap', { pitch: p });
      return;
    }
    if (r.kind === 'wrong') {
      fx.emit('wrong', { pitch: p });
      setWobble((w) => ({ p, k: w.k + 1 }));
      setStreak(0);
      return;
    }
    const from = fruitClient(r.fruit);
    fx.emit('correct', { pitch: p, color: noteOf(p).color, at: from });
    const to = centerOf(pillIcon.current);
    if (from && to) setFlyers((fl) => [...fl, { id: r.fruit.id, kind: r.fruit.kind, from, to }]);
    else setCaught(sim.caught);
    setStreak(sim.streak);
    setFruits([...sim.fruits]);
    setZoneId(null);
    if (isDone(sim)) {
      ended.current = true;
      timers.current.push(
        setTimeout(() => {
          const result = actions.recordSession({
            mode: 'fruitParade',
            level: def.index,
            misses: sim.misses,
          });
          go({ name: 'reward', result });
        }, END_DELAY_MS),
      );
    }
  };

  const landed = (id: number) => {
    setFlyers((fl) => fl.filter((x) => x.id !== id));
    setCaught((c) => c + 1);
  };

  const kinds = useMemo(() => sim.fruits.map((f) => f.kind), [sim]);
  const cardH = short ? 72 : 98;

  return (
    <div className="fp" data-tint={tint ?? undefined} style={{ height: '100%' }}>
      <Stage padding={short ? '20px 16px 16px' : undefined} gap={short ? 10 : 12}>
        <ScreenHeader
          say="say.catchTheFruit"
          title={t('mode.fruitParade')}
          subtitle={t('fruit.sub')}
          onBack={() => go({ name: 'map' })}
          right={
            <div
              data-testid="fruit-count"
              aria-label={`${caught} fruits caught`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: '#FFFDF6',
                borderRadius: 999,
                padding: '6px 12px',
                fontSize: 18,
                fontWeight: 900,
                boxShadow: '0 3px 0 rgba(31,59,42,.18)',
              }}
            >
              <span
                ref={pillIcon}
                key={caught}
                style={{
                  display: 'flex',
                  animation: caught ? 'fp-bump .3s ease both' : undefined,
                }}
              >
                <FruitIcon kind="apple" />
              </span>
              x{caught}
            </div>
          }
        />

        <FitBox w={CARD_W} h={CARD_H}>
          <div
            ref={svgRef}
            style={{
              position: 'relative',
              background: '#FFFDF6',
              borderRadius: 24,
              height: CARD_H,
              width: CARD_W,
              boxShadow: CARD_SHADOW,
              overflow: 'hidden',
            }}
          >
            <svg aria-hidden="true" width={CARD_W} height={CARD_H} style={{ position: 'absolute', inset: 0 }}>
              <rect x="60" y="30" width="54" height="170" rx="16" fill="#CFE8B8" />
            </svg>
            <Staff
              clef="treble"
              width={CARD_W}
              height={CARD_H}
              layout="single"
              geometry="rain"
              notes={[]}
              ariaLabel={t('fruit.aria')}
              style={{ position: 'absolute', inset: 0 }}
            >
              {fruits.map((f) => {
                const y = staffY('treble', f.pitch, 'rain');
                const colored = f.id === zoneId && (helpers || f.missed);
                return (
                  <g
                    key={f.id}
                    data-testid="fruit"
                    data-pitch={f.pitch}
                    ref={(el) => {
                      if (el) fruitEls.current.set(f.id, el);
                      else fruitEls.current.delete(f.id);
                    }}
                    transform={`translate(${f.x} 0)`}
                  >
                    {ledgerYs(y, STAFF_PRESETS.rain).map((ly) => (
                      <line key={ly} x1={-14} y1={ly} x2={14} y2={ly} stroke={INK} strokeWidth={2} />
                    ))}
                    <ellipse
                      cx={0}
                      cy={y}
                      rx={12}
                      ry={9}
                      transform={`rotate(-20 0 ${y})`}
                      fill={colored ? noteOf(f.pitch).color : INK}
                      stroke={INK}
                      strokeWidth={2.5}
                      style={{ transition: 'fill .2s ease' }}
                    />
                    <FruitArt kind={f.kind} y={y} />
                  </g>
                );
              })}
              <text x="124" y="232" fontSize="15" fontWeight="800" fontFamily="Nunito, sans-serif" fill="#3E7A4F">
                {t('fruit.zone')}
              </text>
            </Staff>
            <div style={{ position: 'absolute', left: 12, top: 190 }}>
              <Momo size={56} state={momo.state} pulse={momo.pulse} />
            </div>
          </div>
        </FitBox>

        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          <div
            role="img"
            aria-label={`${streak % STREAK_FOR_SPEEDUP} in a row`}
            style={{ ...infoCard, background: '#DFF3D8', height: cardH }}
          >
            <div style={{ display: 'flex', gap: 6 }}>
              {Array.from({ length: STREAK_FOR_SPEEDUP }, (_, i) => (
                <div
                  key={i}
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    background: i < streak % STREAK_FOR_SPEEDUP ? '#3DDC84' : '#B9D9AE',
                    transition: 'background .2s ease',
                  }}
                />
              ))}
            </div>
            <svg width="34" height="20" viewBox="0 0 34 20" aria-hidden="true">
              <path
                d="M4 3l8 7-8 7M16 3l8 7-8 7"
                stroke="#3E7A4F"
                strokeWidth="3.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div role="img" aria-label={`${caught} of ${sim.total} fruits`} style={{ ...infoCard, background: '#FFE9A8', height: cardH }}>
            <div
              style={{
                display: 'flex',
                gap: 4,
                flexWrap: 'wrap',
                justifyContent: 'center',
              }}
            >
              {kinds.map((k, i) => (
                <FruitIcon
                  key={i}
                  kind={k}
                  size={24}
                  style={{
                    opacity: i < caught ? 1 : 0.3,
                    transition: 'opacity .2s ease',
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <div style={{ flex: 1 }} />
        <Keyboard keys={def.keys} notation="hidden" showDots height={200} wobble={wobble.p} wobbleKey={wobble.k} onKey={onKey} />
      </Stage>
      {typeof document !== 'undefined' &&
        createPortal(
          flyers.map((f) => <FlyingFruit key={f.id} f={f} onDone={() => landed(f.id)} />),
          document.body,
        )}
    </div>
  );
}

const infoCard: CSSProperties = {
  flex: 1,
  borderRadius: 16,
  padding: '10px 12px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  boxSizing: 'border-box',
};
