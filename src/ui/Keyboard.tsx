import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { noteOf, noteName, type Notation, type Pitch } from '../core/notes';
import { solfegeName, t } from '../i18n';
import type { KeyboardProps } from './types';
import { blackKeyLefts, keyboardStyle } from './keyboardLayout';
import { PRESS_KEYFRAMES, PRESS_TIMING, WOBBLE_KEYFRAMES, WOBBLE_TIMING, rgba } from './anim';
import './ui.css';

const PAPER = '#FFFDF6';
const PRESSED = '#FFF4CF';
const REST_SHADOW = 'inset 0 -6px 0 rgba(31,59,42,.12)';

export type KeyboardExtraProps = {
  /** JPicnic-style static glow (inset 0 -12px in note color) on these keys — chord "seat" hints. */
  glow?: Pitch[];
  style?: CSSProperties;
};

function mainLabel(p: Pitch, notation: Notation): string {
  const n = noteOf(p);
  if (notation === 'hidden') return '';
  return notation === 'letters' ? n.letter : solfegeName(n.id);
}

function subLabel(p: Pitch, notation: Notation, sub: Notation | undefined): string {
  if (sub) return noteName(noteOf(p).id, sub);
  return notation === 'both' ? noteOf(p).letter : '';
}

export function Keyboard({
  keys,
  notation,
  showDots = true,
  subNotation,
  lit = [],
  hint = null,
  wobble = null,
  wobbleKey = 0,
  disabled = false,
  height = 220,
  onKey,
  glow = [],
  style,
}: KeyboardProps & KeyboardExtraProps) {
  const hidden = notation === 'hidden';
  const st = keyboardStyle(keys.length, height, hidden);
  const blacks = blackKeyLefts(keys);
  const refs = useRef(new Map<Pitch, HTMLButtonElement>());
  const [pressed, setPressed] = useState<Pitch | null>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // JStaff/JBridge always render a sub-label row; keep the empty row so label height matches.
  const hasSubRow = !hidden && (subNotation !== undefined || notation === 'both');

  useEffect(() => {
    if (!wobble) return;
    refs.current.get(wobble)?.animate?.(WOBBLE_KEYFRAMES, WOBBLE_TIMING);
  }, [wobble, wobbleKey]);

  useEffect(() => () => clearTimeout(pressTimer.current), []);

  const fire = (p: Pitch, el: HTMLElement) => {
    if (disabled) return;
    el.animate?.(PRESS_KEYFRAMES, PRESS_TIMING);
    setPressed(p);
    clearTimeout(pressTimer.current);
    pressTimer.current = setTimeout(() => setPressed(null), 270);
    const r = el.getBoundingClientRect();
    onKey(p, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };

  return (
    <div
      style={{
        position: 'relative',
        height,
        // Short phones: the keybed gives up height before anything overflows the Stage.
        flexShrink: 1,
        minHeight: Math.min(height, 150),
        background: '#3E7A4F',
        borderRadius: 22,
        padding: '10px 6px 6px',
        boxSizing: 'border-box',
        boxShadow: '0 8px 0 #285638',
        ...style,
      }}
    >
      <div role="group" aria-label={t('keys.aria')} style={{ display: 'flex', gap: st.gap, height: '100%' }}>
        {keys.map((p) => {
          const n = noteOf(p);
          const isLit = lit.includes(p);
          const isHint = hint === p && !isLit;
          const isGlow = glow.includes(p) && !isLit;
          const top = mainLabel(p, notation);
          const sub = subLabel(p, notation, subNotation);
          const keyStyle: CSSProperties & Record<'--ui-c' | '--ui-ring', string> = {
            '--ui-c': n.color,
            '--ui-ring': rgba(n.color, 0.45),
            font: 'inherit',
            flex: 1,
            minWidth: 0,
            height: '100%',
            background: isLit ? n.color : pressed === p ? PRESSED : PAPER,
            border: 0,
            borderRadius: `0 0 ${st.radius}px ${st.radius}px`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            alignItems: 'center',
            padding: `0 0 ${st.bottomPad}px`,
            gap: hidden ? 0 : st.labelGap,
            color: '#1F3B2A',
            boxShadow: isGlow ? `inset 0 -12px 0 ${n.color}` : REST_SHADOW,
            transformOrigin: 'top center',
            transition: st.transition,
            animation: isHint ? 'ui-hint 1.2s ease-in-out infinite' : 'none',
            cursor: disabled ? 'default' : 'pointer',
          };
          return (
            <button
              key={p}
              ref={(el) => {
                if (el) refs.current.set(p, el);
                else refs.current.delete(p);
              }}
              type="button"
              className="ui-key"
              aria-label={`${solfegeName(n.id)} ${n.letter}`}
              aria-disabled={disabled || undefined}
              data-pitch={p}
              style={keyStyle}
              onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
                if (e.button !== 0) return;
                fire(p, e.currentTarget);
              }}
              onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
                if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                  e.preventDefault();
                  fire(p, e.currentTarget);
                }
              }}
            >
              <div
                style={{
                  width: st.dotSize,
                  height: st.dotSize,
                  borderRadius: '50%',
                  background: showDots ? n.color : 'transparent',
                  flexShrink: 0,
                }}
              />
              {!hidden && <div style={{ fontSize: st.labelSize, fontWeight: 900 }}>{top}</div>}
              {hasSubRow && <div style={{ fontSize: st.subSize, fontWeight: 800, color: '#3E7A4F' }}>{sub}</div>}
            </button>
          );
        })}
      </div>
      <div
        aria-hidden="true"
        style={{ position: 'absolute', top: 10, left: 6, right: 6, height: `${(st.blackHeight / height) * 100}%`, pointerEvents: 'none' }}
      >
        {blacks.map((left) => (
          <div
            key={left}
            style={{
              position: 'absolute',
              left: `${left}%`,
              width: '7%',
              height: '100%',
              background: '#1F3B2A',
              borderRadius: '0 0 6px 6px',
            }}
          />
        ))}
      </div>
    </div>
  );
}
