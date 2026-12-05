import type { CSSProperties, ReactNode } from 'react';
import { t, type StringKey } from '../../i18n';
import { CHORDS, chordName, type ChordQuality } from '../../core/chords';
import { noteOf, type Notation } from '../../core/notes';
import type { ChordId } from '../../core/types';
import { Staff, uiAnim } from '../../ui';
import './chordPicnic.css';

const INK = '#1F3B2A';
const PAPER = '#FFFDF6';

export interface Wobble<T> {
  id: T | null;
  k: number;
}

type At = { x: number; y: number };

function centerOf(el: HTMLElement): At {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function PaperButton({
  children,
  ariaLabel,
  background = PAPER,
  wobbleKey,
  testId,
  onTap,
  style,
}: {
  children: ReactNode;
  ariaLabel: string;
  background?: string;
  wobbleKey: number;
  testId: string;
  onTap: (at: At) => void;
  style?: CSSProperties;
}) {
  return (
    <button
      type="button"
      className="picnic-card"
      aria-label={ariaLabel}
      data-testid={testId}
      onClick={(e) => onTap(centerOf(e.currentTarget))}
      style={{
        font: 'inherit',
        flex: 1,
        minWidth: 0,
        minHeight: 120,
        border: 0,
        borderRadius: 22,
        background,
        color: INK,
        boxShadow: '0 4px 0 rgba(31,59,42,.15)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        padding: '4px 4px 10px',
        animation: wobbleKey > 0 ? uiAnim.wobble : 'none',
        ...style,
      }}
    >
      {children}
    </button>
  );
}

/** Level 2: three snowman cards; the kid picks the chord they heard. */
export function PickCards({
  choices,
  notation,
  wobble,
  onPick,
}: {
  choices: ChordId[];
  notation: Notation;
  wobble: Wobble<ChordId>;
  onPick: (id: ChordId, at: At) => void;
}) {
  return (
    <div style={{ display: 'flex', gap: 10 }}>
      {choices.map((id) => (
        <PaperButton
          key={`${id}-${wobble.id === id ? wobble.k : 0}`}
          ariaLabel={t('chord.named', { name: chordName(id, 'both') })}
          testId={`pick-${id}`}
          wobbleKey={wobble.id === id ? wobble.k : 0}
          onTap={(at) => onPick(id, at)}
        >
          <Staff
            clef="treble"
            width={130}
            height={140}
            layout="chord"
            notes={CHORDS[id].pitches.map((p) => ({ pitch: p, fill: noteOf(p).color }))}
            ariaLabel=""
            style={{ width: '100%', pointerEvents: 'none' }}
          />
          <div style={{ fontSize: 16, fontWeight: 900 }}>{chordName(id, notation)}</div>
        </PaperButton>
      ))}
    </div>
  );
}

function SunFace() {
  return (
    <svg width="110" height="110" viewBox="0 0 110 110" aria-hidden="true">
      <g className="amb" style={{ transformOrigin: '55px 55px', animation: 'picnic-rays 18s linear infinite' }}>
        {Array.from({ length: 10 }, (_, i) => (
          <path key={i} d="M55 4 L62 20 L48 20 Z" fill="#FF9F1C" transform={`rotate(${i * 36} 55 55)`} />
        ))}
      </g>
      <circle cx="55" cy="59" r="31" fill="rgba(31,59,42,.15)" />
      <circle cx="55" cy="55" r="31" fill="#FFD23F" />
      <circle cx="45" cy="50" r="4" fill={INK} />
      <circle cx="65" cy="50" r="4" fill={INK} />
      <circle cx="40" cy="62" r="5" fill="#FF5A5F" opacity=".45" />
      <circle cx="70" cy="62" r="5" fill="#FF5A5F" opacity=".45" />
      <path d="M44 62 Q55 74 66 62" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

function RainFace() {
  const cloud = (dy: number, fill: string) => (
    <g fill={fill} transform={`translate(0 ${dy})`}>
      <circle cx="35" cy="50" r="18" />
      <circle cx="56" cy="40" r="23" />
      <circle cx="77" cy="50" r="17" />
      <rect x="20" y="48" width="72" height="22" rx="11" />
    </g>
  );
  return (
    <svg width="110" height="110" viewBox="0 0 110 110" aria-hidden="true">
      {[38, 55, 72].map((x, i) => (
        <path
          key={x}
          className="amb"
          d={`M${x} 80 q-5 8 0 11 q5 -3 0 -11 z`}
          fill="#4D96FF"
          style={{ animation: `picnic-rain 1.4s ease-in ${(i * 0.45).toFixed(2)}s infinite` }}
        />
      ))}
      {cloud(4, 'rgba(31,59,42,.15)')}
      {cloud(0, PAPER)}
      <circle cx="47" cy="50" r="4" fill={INK} />
      <circle cx="65" cy="50" r="4" fill={INK} />
      <path d="M47 64 Q56 57 65 64" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

const FACES: { q: ChordQuality; label: StringKey; bg: string; face: () => ReactNode }[] = [
  { q: 'major', label: 'chord.happy', bg: '#FFE9A8', face: SunFace },
  { q: 'minor', label: 'chord.sad', bg: '#D6E4F5', face: RainFace },
];

/** Level 3: major (sunny) vs minor (rainy) face cards. */
export function QualityCards({ wobble, onPick }: { wobble: Wobble<ChordQuality>; onPick: (q: ChordQuality, at: At) => void }) {
  return (
    <div style={{ display: 'flex', gap: 10 }}>
      {FACES.map((f) => (
        <PaperButton
          key={`${f.q}-${wobble.id === f.q ? wobble.k : 0}`}
          ariaLabel={t('chord.named', { name: t(f.label) })}
          testId={`quality-${f.q}`}
          background={f.bg}
          wobbleKey={wobble.id === f.q ? wobble.k : 0}
          onTap={(at) => onPick(f.q, at)}
          style={{ minHeight: 150 }}
        >
          {f.face()}
          <div style={{ background: PAPER, borderRadius: 999, padding: '2px 12px', fontSize: 16, fontWeight: 900 }}>{t(f.label)}</div>
        </PaperButton>
      ))}
    </div>
  );
}
