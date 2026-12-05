import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useSayOnMount } from '../../audio/useSay';
import { solfegeName, t } from '../../i18n';
import { audio } from '../../audio';
import { Character } from '../../characters';
import { MODE_INFO } from '../../core/journey';
import { getLevel, keyLabels } from '../../core/levels';
import { noteOf, type NoteId, type Pitch } from '../../core/notes';
import { makeRounds } from '../../core/rounds';
import { shouldHint } from '../../core/scoring';
import { useFx, useReducedMotion } from '../../fx';
import { useGameStore } from '../../state/store';
import { useNav } from '../../state/nav';
import { JungleTop, Keyboard, PillButton, ProgressDots, ScreenHeader, Stage } from '../../ui';
import type { ModeScreenProps } from '../types';
import { echoTitle, isBusy, judgeTap, listenLabel, slotView, type EchoView, type SlotAnim } from './echoLogic';
import './echo.css';

const INK = '#1F3B2A';
const NOTE_GAP = 650;
const SINGER_SIZE = 96;
const SING_LEAD = 300;
const WIN_DELAY = 450;
const NEXT_ROUND_DELAY = 2600;
const PAD_EDGE: Partial<Record<NoteId, string>> = { C: '#B8383D', E: '#C79A10', G: '#1A8C82' };
const PAD_KEYFRAMES: Keyframe[] = [
  { transform: 'translateY(0) scale(1)', offset: 0 },
  { transform: 'translateY(6px) scale(.96)', offset: 0.3 },
  { transform: 'translateY(-4px) scale(1.04)', offset: 0.6 },
  { transform: 'translateY(0) scale(1)', offset: 1 },
];
const PAD_TIMING: KeyframeAnimationOptions = { duration: 300, easing: 'cubic-bezier(.2,.8,.3,1)' };

interface RoundState {
  got: number;
  singing: number;
  cue: boolean;
  sung: boolean;
  won: boolean;
  wrong: boolean;
  fresh: boolean;
  lit: Pitch | null;
  missesThisRound: number;
}

const FRESH_ROUND: RoundState = { got: 0, singing: -1, cue: false, sung: false, won: false, wrong: false, fresh: false, lit: null, missesThisRound: 0 };

/** `?seed=` pins the round order (e2e, screenshots). */
function newSeed(): number | string {
  const pinned = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('seed');
  return pinned ?? Math.floor(Math.random() * 1e9);
}

export function EchoScreen({ level }: ModeScreenProps) {
  useSayOnMount('say.kikiWillSing');
  const def = getLevel('echo', level);
  const rounds = useMemo(() => makeRounds(def, newSeed()), [def]);
  const info = MODE_INFO.echo;
  const notation = useGameStore((s) => s.settings.notation);
  const recordSession = useGameStore((s) => s.actions.recordSession);
  const go = useNav((s) => s.go);
  const fx = useFx();
  const reduced = useReducedMotion();

  const [roundIdx, setRoundIdx] = useState(0);
  const [r, setR] = useState<RoundState>(FRESH_ROUND);
  const [nonce, setNonce] = useState(0);
  const [floatAt, setFloatAt] = useState(-1);
  const [singerAnim, setSingerAnim] = useState<'none' | 'sing' | 'dance'>('none');
  const [done, setDone] = useState(0);
  const [bump, setBump] = useState(0);
  const [hmm, setHmm] = useState(0);
  const [wrongKey, setWrongKey] = useState<Pitch | null>(null);

  const misses = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const cancelSong = useRef<(() => void) | null>(null);
  const padRefs = useRef(new Map<Pitch, HTMLElement>());
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotsRef = useRef<HTMLDivElement>(null);

  const seq = rounds[roundIdx]!.expected;
  const view: EchoView = { seq, got: r.got, singing: r.singing, cue: r.cue, sung: r.sung, won: r.won, wrong: r.wrong, fresh: r.fresh };
  const busy = isBusy(view);
  const labels = keyLabels(def.labels, notation);
  const usePads = def.input === 'pads';

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  const stopAll = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    cancelSong.current?.();
    cancelSong.current = null;
  }, []);

  useEffect(() => stopAll, [stopAll]);

  const bounce = (p: Pitch) => padRefs.current.get(p)?.animate?.(PAD_KEYFRAMES, PAD_TIMING);

  const sing = useCallback(
    (notes: Pitch[], voiceTurn: boolean) => {
      stopAll();
      setR((s) => ({ ...s, got: 0, cue: true, sung: true, won: false, wrong: false, fresh: false }));
      later(() => {
        cancelSong.current = audio.playSequence(notes, NOTE_GAP, (k) => {
          setR((s) => ({ ...s, cue: false, singing: k, lit: notes[k]! }));
          setFloatAt(k);
          setSingerAnim('sing');
          setNonce((n) => n + 1);
          if (usePads) bounce(notes[k]!);
        });
      }, SING_LEAD);
      later(() => {
        setR((s) => ({ ...s, cue: false, singing: -1, lit: null }));
        setSingerAnim('none');
        if (voiceTurn) audio.voice('say.yourTurn');
      }, SING_LEAD + notes.length * NOTE_GAP);
    },
    [later, stopAll, usePads],
  );

  // First song starts by itself once sound is unlocked; otherwise the Listen tap (a user gesture) starts it.
  useEffect(() => {
    if (!audio.isUnlocked()) return;
    const t = setTimeout(() => sing(rounds[0]!.expected, true), 700);
    return () => clearTimeout(t);
  }, [rounds, sing]);

  const nextRound = useCallback(() => {
    stopAll();
    const next = roundIdx + 1;
    if (next >= rounds.length) {
      const result = recordSession({ mode: 'echo', level: def.index, misses: misses.current });
      go({ name: 'reward', result });
      return;
    }
    setRoundIdx(next);
    setR(FRESH_ROUND);
    setSingerAnim('none');
    setFloatAt(-1);
    later(() => sing(rounds[next]!.expected, next < 2), 500);
  }, [def.index, go, later, recordSession, roundIdx, rounds, sing, stopAll]);

  const flyStar = (k: number) => {
    const slot = slotRefs.current[k]?.getBoundingClientRect();
    const dots = dotsRef.current?.getBoundingClientRect();
    if (!slot || !dots) return;
    fx.emit('starEarned', {
      at: { x: slot.left + slot.width / 2, y: slot.top + slot.height / 2 },
      target: { x: dots.left + done * 16 + 6, y: dots.top + dots.height / 2 },
      step: done,
    });
  };

  const onTap = (p: Pitch, at: { x: number; y: number }) => {
    if (usePads) bounce(p);
    const verdict = judgeTap(view, p);
    if (verdict === 'ignored') {
      fx.emit('keyTap', { pitch: p, at });
      return;
    }
    if (verdict === 'wrong') {
      misses.current += 1;
      fx.emit('wrong', { pitch: p, at });
      setR((s) => ({ ...s, wrong: true, fresh: false, missesThisRound: s.missesThisRound + 1 }));
      setNonce((n) => n + 1);
      setHmm((n) => n + 1);
      setWrongKey(p);
      later(() => sing(seq, false), 1200);
      return;
    }
    const k = r.got;
    const slot = slotRefs.current[k]?.getBoundingClientRect();
    const slotAt = slot ? { x: slot.left + slot.width / 2, y: slot.top + slot.height / 2 } : at;
    setR((s) => ({ ...s, got: s.got + 1, wrong: false, fresh: true }));
    setNonce((n) => n + 1);
    if (verdict === 'partial') {
      fx.emit('keyTap', { pitch: p, at });
      return;
    }
    fx.emit('correct', { pitch: p, at: slotAt, color: noteOf(p).color });
    later(() => {
      setR((s) => ({ ...s, won: true }));
      setSingerAnim('dance');
      audio.voice('say.perfectEcho');
      flyStar(k);
      setDone((d) => d + 1);
      setBump((b) => b + 1);
      later(nextRound, NEXT_ROUND_DELAY);
    }, WIN_DELAY);
  };

  const onListen = () => {
    if (busy) return;
    void audio.unlock();
    if (r.won) nextRound();
    else sing(seq, !r.sung);
  };

  const hintPitch = !busy && r.sung && !r.won && shouldHint(r.missesThisRound) ? (seq[r.got] ?? null) : null;
  const singerState = r.won ? 'happy' : busy ? 'talk' : r.wrong ? 'hmm' : 'idle';
  const singerAnimCss =
    reduced || singerAnim === 'none'
      ? 'none'
      : singerAnim === 'dance'
        ? 'echo-dance .8s ease-in-out 3'
        : 'echo-sing .4s ease both';
  const title = echoTitle(view, t('name.parrot'));

  return (
    <Stage gap={16} style={{ minHeight: 0 }}>
      <div data-testid="echo-screen" hidden />
      <JungleTop variant="echo" />

      <ScreenHeader
        say="say.kikiWillSing"
        title={t('mode.echo')}
        subtitle={t('echo.sub', { name: t('name.parrot') })}
        onBack={() => go({ name: 'map' })}
        right={
          <div ref={dotsRef}>
            <ProgressDots total={rounds.length} filled={done} bumpKey={bump} />
          </div>
        }
      />

      <div style={{ position: 'relative', height: 130, flexShrink: 0, display: 'flex', justifyContent: 'center', alignItems: 'flex-end' }}>
        <div style={{ position: 'relative', width: 96, height: 110 }}>
          {seq.map((p, k) => (
            <div
              key={k === floatAt ? `f${k}-${nonce}` : `f${k}`}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 76,
                top: 20,
                fontSize: 30,
                fontWeight: 900,
                color: noteOf(p).color,
                opacity: 0,
                animation: k === floatAt && busy && !reduced ? 'echo-float 1s ease-out both' : 'none',
              }}
            >
              ♪
            </div>
          ))}
          <div
            key={`singer-${singerAnim}-${singerAnim === 'sing' ? nonce : 0}`}
            style={{ width: 96, height: 110, transformOrigin: '50% 100%', animation: singerAnimCss, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
          >
            <Character
              animal={info.animal}
              state={singerState}
              pulse={singerState === 'hmm' ? hmm : 0}
              size={SINGER_SIZE}
              aria-label={busy ? t('echo.singing', { name: t('name.parrot') }) : t('name.parrot')}
            />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, position: 'relative', flexShrink: 0 }}>
        <div
          key={r.won ? `won-${roundIdx}` : 'title'}
          aria-live="polite"
          data-testid="echo-title"
          style={{ fontSize: 18, fontWeight: 900, animation: r.won ? (reduced ? 'echo-fade .15s both' : 'echo-pop .35s cubic-bezier(.3,1.6,.5,1) both') : 'none' }}
        >
          {title}
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          {seq.map((p, k) => {
            const sv = slotView(view, k);
            return (
              <Slot
                key={`${roundIdx}-${k}`}
                pitch={p}
                filled={sv.filled}
                anim={sv.anim}
                sparks={sv.sparks && !reduced}
                showText={labels.notation !== 'hidden'}
                notation={notation}
                animKey={sv.anim === 'pop' || sv.anim === 'wobble' ? nonce : 0}
                reduced={reduced}
                ref={(el) => {
                  slotRefs.current[k] = el;
                }}
              />
            );
          })}
        </div>
        <PillButton icon="speaker" onClick={onListen} ariaLabel={listenLabel(view)}>
          {listenLabel(view)}
        </PillButton>
      </div>

      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0 }}>
        {usePads ? (
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${def.keys.length}, minmax(0, 1fr))`, gap: 10 }}>
            {def.keys.map((p) => (
              <Pad
                key={p}
                pitch={p}
                notation={notation}
                lit={r.lit === p}
                hint={hintPitch === p}
                onTap={onTap}
                ref={(el) => {
                  if (el) padRefs.current.set(p, el);
                  else padRefs.current.delete(p);
                }}
              />
            ))}
          </div>
        ) : (
          <Keyboard keys={def.keys} {...labels} lit={r.lit ? [r.lit] : []} hint={hintPitch} wobble={wrongKey} wobbleKey={hmm} onKey={onTap} />
        )}
      </div>
    </Stage>
  );
}

function slotLabel(p: Pitch, notation: string): string {
  const n = noteOf(p);
  return notation === 'letters' ? n.letter : solfegeName(n.id);
}

function Slot({
  pitch,
  filled,
  anim,
  sparks,
  showText,
  notation,
  animKey,
  reduced,
  ref,
}: {
  pitch: Pitch;
  filled: boolean;
  anim: SlotAnim;
  sparks: boolean;
  showText: boolean;
  notation: string;
  animKey: number;
  reduced: boolean;
  ref: (el: HTMLDivElement | null) => void;
}) {
  const color = noteOf(pitch).color;
  const animation =
    anim === 'wobble'
      ? 'echo-wobble .42s ease both'
      : anim === 'pop'
        ? reduced
          ? 'echo-fade .15s both'
          : 'echo-pop .3s cubic-bezier(.3,1.6,.5,1) both'
        : anim === 'wait'
          ? 'echo-wait 1.2s ease-in-out infinite'
          : 'none';
  return (
    <div ref={ref} data-testid="echo-slot" data-filled={filled} data-pitch={filled ? pitch : undefined} style={{ position: 'relative', width: 70, height: 70 }}>
      <div
        key={`${anim}-${animKey}`}
        className={anim === 'wait' ? 'amb' : undefined}
        style={{
          width: 70,
          height: 70,
          borderRadius: 22,
          border: filled ? 0 : '3px dashed #BFAF86',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: filled ? 20 : 28,
          fontWeight: 900,
          color: filled ? INK : '#8A7A50',
          background: filled ? color : '#FFFDF6',
          boxShadow: filled ? '0 4px 0 rgba(31,59,42,.25)' : 'none',
          transition: 'background .2s ease',
          animation,
        }}
      >
        {filled ? (showText ? slotLabel(pitch, notation) : '') : '?'}
      </div>
      <div style={{ position: 'absolute', left: 35, top: 35, width: 0, height: 0 }}>
        {sparks &&
          Array.from({ length: 6 }, (_, j) => (
            <div key={`${j}-${animKey}`} style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transform: `rotate(${j * 60}deg)` }}>
              <div
                style={{
                  position: 'absolute',
                  left: -4,
                  top: -4,
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: [color, '#FFD23F', '#FF8A3D'][j % 3],
                  opacity: 0,
                  animation: 'echo-fly .5s ease-out both',
                }}
              />
            </div>
          ))}
      </div>
    </div>
  );
}

function Pad({
  pitch,
  notation,
  lit,
  hint,
  onTap,
  ref,
}: {
  pitch: Pitch;
  notation: string;
  lit: boolean;
  hint: boolean;
  onTap: (p: Pitch, at: { x: number; y: number }) => void;
  ref: (el: HTMLButtonElement | null) => void;
}) {
  const n = noteOf(pitch);
  const letters = notation === 'letters';
  const style: CSSProperties = {
    font: 'inherit',
    position: 'relative',
    height: 150,
    border: 0,
    borderRadius: 26,
    background: n.color,
    color: INK,
    fontSize: 26,
    fontWeight: 900,
    boxShadow: `0 7px 0 ${PAD_EDGE[n.id] ?? INK}, 0 0 0 ${lit ? '5px' : '0px'} rgba(255,253,246,.9)`,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    filter: `brightness(${lit ? 1.12 : 1})`,
    transition: 'filter .15s ease, box-shadow .15s ease',
  };
  return (
    <button
      ref={ref}
      type="button"
      aria-label={solfegeName(n.id)}
      data-pitch={pitch}
      style={style}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        const b = e.currentTarget.getBoundingClientRect();
        onTap(pitch, { x: b.left + b.width / 2, y: b.top + b.height / 2 });
      }}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          const b = e.currentTarget.getBoundingClientRect();
          onTap(pitch, { x: b.left + b.width / 2, y: b.top + b.height / 2 });
        }
      }}
    >
      {hint && (
        <span
          className="amb"
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: -6,
            borderRadius: 30,
            border: '5px solid rgba(255,253,246,.95)',
            animation: 'echo-glow 1.2s ease-in-out infinite',
            pointerEvents: 'none',
          }}
        />
      )}
      {letters ? n.letter : solfegeName(n.id)}
      <span style={{ fontSize: 16, fontWeight: 800 }}>{letters ? solfegeName(n.id) : n.letter}</span>
    </button>
  );
}
