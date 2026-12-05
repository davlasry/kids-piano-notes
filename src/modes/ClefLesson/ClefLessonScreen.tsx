import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { solfegeName, t } from '../../i18n';
import { audio } from '../../audio';
import { getLevel } from '../../core/levels';
import { noteOf, type Pitch } from '../../core/notes';
import { useFx, useReducedMotion } from '../../fx';
import { useNav } from '../../state/nav';
import { useGameStore } from '../../state/store';
import { CARD_SHADOW, Chip, CtaButton, ScreenHeader, Stage } from '../../ui';
import type { ModeScreenProps } from '../types';
import { introVoice, lessonSteps, nextStep } from './clefLesson';
import './clefs.css';

const INK = '#1F3B2A';
const DROP_DELAYS = [0.15, 0.5, 0.85];
const CTA_DELAY = 1.2;
const FIRST_STEP_MS = 1900;
const NEXT_STEP_MS = 1100;
const VOICE_AFTER_NOTE_MS = 700;

type Pt = { x: number; y: number };

/** Shrinks the card stack uniformly on short phones (360×640) so the lesson never scrolls. */
function useFitScale() {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const update = () => {
      const need = i.offsetHeight;
      setScale(need > o.clientHeight && need > 0 ? o.clientHeight / need : 1);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, []);
  return { outer, inner, scale };
}

export function ClefLessonScreen({ level }: ModeScreenProps) {
  const def = getLevel('clefs', level);
  const steps = useMemo(() => lessonSteps(def.index), [def.index]);
  const notation = useGameStore((s) => s.settings.notation);
  const recordSession = useGameStore((s) => s.actions.recordSession);
  const go = useNav((s) => s.go);
  const fx = useFx();
  const reduced = useReducedMotion();
  const fit = useFitScale();

  const [met, setMet] = useState<Pitch[]>([]);
  const [active, setActive] = useState<Pitch | null>(null);
  const [tapNonce, setTapNonce] = useState(0);
  const [lastTap, setLastTap] = useState<Pitch | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const noteRefs = useRef(new Map<Pitch, SVGGraphicsElement>());

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
    },
    [],
  );

  const present = useCallback(
    (p: Pitch) => {
      setActive(p);
      audio.playNote(p);
      later(() => audio.voice(introVoice(p, notation)), VOICE_AFTER_NOTE_MS);
    },
    [later, notation],
  );

  useEffect(() => {
    const t1 = setTimeout(() => audio.voice('say.meetTheClefs'), 300);
    const t2 = setTimeout(() => present(steps[0]!), FIRST_STEP_MS);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
    // Lesson intro runs once per mount.
  }, []);

  const noteAt = (p: Pitch): Pt | undefined => {
    const r = noteRefs.current.get(p)?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined;
  };

  const onCard = (p: Pitch) => {
    void audio.unlock();
    const at = noteAt(p);
    setLastTap(p);
    setTapNonce((n) => n + 1);
    if (p !== active) {
      fx.emit('keyTap', { pitch: p, at });
      return;
    }
    fx.emit('correct', { pitch: p, at, color: noteOf(p).color });
    const nowMet = [...met, p];
    setMet(nowMet);
    setActive(null);
    const next = nextStep(steps, nowMet);
    if (next === -1) later(() => audio.voice('say.middleDo'), 600);
    else later(() => present(steps[next]!), NEXT_STEP_MS);
  };

  const done = nextStep(steps, met) === -1;

  const onCta = () => {
    if (!done) {
      fx.emit('lockedTap');
      if (active) present(active);
      return;
    }
    const result = recordSession({ mode: 'clefs', level: def.index, misses: 0 });
    go({ name: 'reward', result });
  };

  const drop = (i: number): CSSProperties => ({
    animation: reduced
      ? `clefs-fade .15s ease ${DROP_DELAYS[i] ?? 0}s both`
      : `clefs-drop .52s cubic-bezier(.3,1.4,.5,1) ${DROP_DELAYS[i] ?? 0}s both`,
  });

  const cardProps = (p: Pitch) => ({
    pitch: p,
    active: active === p,
    met: met.includes(p),
    bounce: lastTap === p ? tapNonce : 0,
    reduced,
    onTap: () => onCard(p),
    noteRef: (el: SVGGraphicsElement | null) => {
      if (el) noteRefs.current.set(p, el);
      else noteRefs.current.delete(p);
    },
  });

  const order = (p: Pitch) => steps.indexOf(p);

  return (
    <Stage gap={14}>
      <ScreenHeader say="say.meetTheClefs" title={t('mode.clefs')} titleSize={26} onBack={() => go({ name: 'map' })} />

      <div ref={fit.outer} style={{ flex: 1, minHeight: 0, position: 'relative' }}>
        <div
          ref={fit.inner}
          data-testid="clefs-stack"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            transformOrigin: 'top center',
            transform: fit.scale < 1 ? `scale(${fit.scale.toFixed(3)})` : undefined,
          }}
        >
          <div style={drop(0)}>
            <StaffCard
              {...cardProps('G4')}
              rotate={-1}
              title={t('clefs.sol')}
              chip={t('clefs.high')}
              chipBg="#CFE8B8"
              ariaLabel={t('clefs.solAria')}
              bandY={66}
              noteY={72}
              glyph={
                <text x="6" y="96" fontSize="84" fontFamily="'Noto Music', serif" fill={INK}>
                  𝄞
                </text>
              }
              arrow={t('clefs.solHere')}
              caption={
<WithNote text={t('clefs.snail')} note={solfegeName('G')} />
              }
              testId={`clef-card-${order('G4')}`}
            />
          </div>
          <div style={drop(1)}>
            <StaffCard
              {...cardProps('F3')}
              rotate={1}
              title={t('clefs.fa')}
              chip={t('clefs.low')}
              chipBg="#E2D6B4"
              ariaLabel={t('clefs.faAria')}
              bandY={34}
              noteY={40}
              glyph={
                <text x="10" y="74" fontSize="70" fontFamily="'Noto Music', serif" fill={INK}>
                  𝄢
                </text>
              }
              arrow={t('clefs.faHere')}
              caption={
<WithNote text={t('clefs.hug')} note={solfegeName('F')} />
              }
              testId={`clef-card-${order('F3')}`}
            />
          </div>
          <div style={drop(2)}>
            <TreeCard {...cardProps('C4')} testId={`clef-card-${order('C4')}`} />
          </div>
        </div>
      </div>

      <div
        style={{
          flexShrink: 0,
          animation: reduced ? `clefs-fade .15s ease ${CTA_DELAY}s both` : `clefs-drop .52s cubic-bezier(.3,1.4,.5,1) ${CTA_DELAY}s both`,
        }}
      >
        <CtaButton
          size="lg"
          breathing={done}
          onClick={onCta}
          ariaLabel={t('clefs.try')}
          style={done ? undefined : { opacity: 0.6 }}
        >
          <span data-testid="clefs-cta">{t('clefs.try')}</span>
        </CtaButton>
      </div>
    </Stage>
  );
}

interface StepProps {
  pitch: Pitch;
  active: boolean;
  met: boolean;
  /** Changes on every tap of this card → replays the note bounce. */
  bounce: number;
  reduced: boolean;
  onTap: () => void;
  noteRef: (el: SVGGraphicsElement | null) => void;
  testId: string;
}

function stepLabel(p: Pitch, met: boolean, active: boolean): string {
  const n = noteOf(p);
  return `${solfegeName(n.id)} ${n.letter}${met ? `, ${t('clefs.met')}` : active ? `, ${t('clefs.tapMe')}` : ''}`;
}

function StaffCard({
  pitch,
  active,
  met,
  bounce,
  reduced,
  onTap,
  noteRef,
  testId,
  rotate,
  title,
  chip,
  chipBg,
  ariaLabel,
  bandY,
  noteY,
  glyph,
  arrow,
  caption,
}: StepProps & {
  rotate: number;
  title: string;
  chip: string;
  chipBg: string;
  ariaLabel: string;
  bandY: number;
  noteY: number;
  glyph: ReactNode;
  arrow: string;
  caption: ReactNode;
}) {
  const color = noteOf(pitch).color;
  return (
    <button
      type="button"
      className="clefs-card"
      data-testid={testId}
      data-active={active || undefined}
      data-met={met || undefined}
      aria-label={stepLabel(pitch, met, active)}
      onClick={onTap}
      style={{
        position: 'relative',
        background: '#FFFDF6',
        borderRadius: 24,
        padding: '14px 16px',
        boxShadow: CARD_SHADOW,
        gap: 6,
        transform: `rotate(${rotate}deg)`,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
        <div style={{ fontSize: 22, fontWeight: 900 }}>{title}</div>
        <Chip background={chipBg}>{chip}</Chip>
      </div>
      <svg viewBox="0 0 326 120" role="img" aria-label={ariaLabel} style={{ display: 'block', width: '100%', height: 'auto' }}>
        <rect
          className={active ? 'amb' : undefined}
          x="0"
          y={bandY}
          width="326"
          height="12"
          rx="6"
          fill={color}
          opacity="0.35"
          style={{ animation: active ? 'clefs-band 1.2s ease-in-out infinite' : 'none' }}
        />
        <g stroke={INK} strokeWidth="2">
          {[24, 40, 56, 72, 88].map((y) => (
            <line key={y} x1="0" y1={y} x2="326" y2={y} />
          ))}
        </g>
        {glyph}
        {active && !reduced && (
          <circle
            className="amb clefs-svg-anim"
            cx="150"
            cy={noteY}
            r="16"
            fill="none"
            stroke={color}
            strokeWidth="4"
            style={{ animation: 'clefs-ring 1.2s ease-out infinite' }}
          />
        )}
        <g key={bounce} className="clefs-svg-anim" style={{ animation: bounce && !reduced ? 'clefs-note .4s cubic-bezier(.3,1.6,.5,1) both' : 'none' }}>
          <ellipse
            ref={noteRef}
            cx="150"
            cy={noteY}
            rx="12"
            ry="9"
            transform={`rotate(-20 150 ${noteY})`}
            fill={color}
            stroke={INK}
            strokeWidth="2.5"
          />
        </g>
        <text x="172" y={noteY + 6} fontSize="18" fontWeight="900" fontFamily="Nunito, sans-serif" fill={INK}>
          {arrow}
        </text>
      </svg>
      <div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.3 }}>{caption}</div>
      {met && <MetSticker color={color} reduced={reduced} />}
    </button>
  );
}

function TreeCard({ pitch, active, met, bounce, reduced, onTap, noteRef, testId }: StepProps) {
  const color = noteOf(pitch).color;
  return (
    <button
      type="button"
      className="clefs-card"
      data-testid={testId}
      data-active={active || undefined}
      data-met={met || undefined}
      aria-label={stepLabel(pitch, met, active)}
      onClick={onTap}
      style={{
        position: 'relative',
        background: '#2F6B45',
        color: '#FFFDF6',
        borderRadius: 24,
        padding: '14px 16px',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        boxShadow: '0 4px 0 #1F4A30',
      }}
    >
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" style={{ overflow: 'visible' }}>
        <rect x="28" y="34" width="8" height="26" rx="3" fill="#C79A6B" />
        <circle cx="32" cy="26" r="20" fill="#8CC77A" />
        <circle cx="22" cy="20" r="10" fill="#4E9A5E" />
        {active && !reduced && (
          <circle
            className="amb clefs-svg-anim"
            cx="32"
            cy="28"
            r="8"
            fill="none"
            stroke="#FFFDF6"
            strokeWidth="3"
            style={{ animation: 'clefs-ring 1.2s ease-out infinite' }}
          />
        )}
        <g key={bounce} className="clefs-svg-anim" style={{ animation: bounce && !reduced ? 'clefs-note .4s cubic-bezier(.3,1.6,.5,1) both' : 'none' }}>
          <circle ref={noteRef} cx="32" cy="28" r="6" fill={color} stroke="#FFFDF6" strokeWidth="2" />
        </g>
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <div style={{ fontSize: 20, fontWeight: 900 }}>{t('clefs.homeTree', { do: solfegeName('C') })}</div>
        <div style={{ fontSize: 15, fontWeight: 700, color: '#DFF3D8' }}>{t('clefs.middleDo', { do: solfegeName('C') })}</div>
      </div>
      {met && <MetSticker color={color} reduced={reduced} />}
    </button>
  );
}

/** Sticker-style check that stamps onto a card once its note is met. */
function MetSticker({ color, reduced }: { color: string; reduced: boolean }) {
  return (
    <div
      data-testid="clef-met"
      aria-hidden="true"
      style={{
        position: 'absolute',
        right: -8,
        top: -14,
        width: 44,
        height: 44,
        borderRadius: '50%',
        background: color,
        border: '3px solid #FFFDF6',
        boxShadow: '0 3px 0 rgba(31,59,42,.25)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: 'rotate(-8deg)',
        animation: reduced ? 'clefs-fade .15s ease both' : 'clefs-stamp .45s cubic-bezier(.3,1.6,.5,1) both',
      }}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </div>
  );
}

function WithNote({ text, note }: { text: string; note: string }) {
  const [pre, post] = text.split('{note}');
  return (
    <>
      {pre}
      <b>{note}</b>
      {post}
    </>
  );
}
