import type { CSSProperties, ReactNode } from 'react';
import { noteOf, type Pitch } from '../core/notes';
import { uiAnim } from './anim';
import './ui.css';

const INK = '#1F3B2A';
const PAPER = '#FFFDF6';
const BTN_SHADOW = '0 3px 0 rgba(31,59,42,.18)';
export const CARD_SHADOW = '0 4px 0 rgba(31,59,42,.15), 0 12px 22px rgba(31,59,42,.10)';

/* ---------- Stage ---------- */

export function Stage({
  children,
  gap = 12,
  background = '#F4EEDC',
  padding = '52px 16px 24px',
  style,
}: {
  children: ReactNode;
  gap?: number;
  background?: string;
  padding?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        background,
        fontFamily: "'Nunito', 'Rubik', system-ui, sans-serif",
        color: INK,
        display: 'flex',
        flexDirection: 'column',
        padding,
        gap,
        overflow: 'hidden',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ---------- Card ---------- */

export function Card({
  children,
  padding = '6px 10px',
  radius = 24,
  rotate,
  flat,
  style,
}: {
  children: ReactNode;
  padding?: string | number;
  radius?: number;
  /** Degrees (JClefs tilts ±1°). */
  rotate?: number;
  /** Only the hard bottom edge, no soft drop (JPicnic/JStaff bubble cards). */
  flat?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        position: 'relative',
        background: PAPER,
        borderRadius: radius,
        padding,
        boxShadow: flat ? '0 4px 0 rgba(31,59,42,.15)' : CARD_SHADOW,
        transform: rotate ? `rotate(${rotate}deg)` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ---------- Icons ---------- */

export function BackIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

export function SpeakerIcon({ size = 24, color = INK, loud }: { size?: number; color?: string; loud?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9z" />
      <path d="M16 9a4 4 0 0 1 0 6" />
      {loud && <path d="M19 6a8 8 0 0 1 0 12" />}
    </svg>
  );
}

export function PlayIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 4l13 8-13 8z" fill={INK} />
    </svg>
  );
}

export function BookIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z" />
      <path d="M8 3v18" />
    </svg>
  );
}

export function StarIcon({ size = 30, style, className }: { size?: number; style?: CSSProperties; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true" style={style} className={className}>
      <path
        d="M15 2l3.6 7.6 8.2 1-6 5.7 1.6 8.2L15 20.4 7.6 24.5l1.6-8.2-6-5.7 8.2-1z"
        fill="#FFC940"
        stroke="#C78A10"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ---------- Buttons ---------- */

/** 48×48 paper square (back / speaker). With `label` + tone 'green' it becomes JPicnic's "🔊 Do" chord button. */
export function IconButton({
  icon,
  ariaLabel,
  onClick,
  label,
  tone = 'paper',
  style,
}: {
  icon: 'back' | 'speaker' | 'speakerLoud';
  ariaLabel: string;
  onClick?: () => void;
  label?: ReactNode;
  tone?: 'paper' | 'green';
  style?: CSSProperties;
}) {
  const green = tone === 'green';
  const glyph =
    icon === 'back' ? (
      <BackIcon />
    ) : (
      <SpeakerIcon size={green ? 18 : 24} color={green ? PAPER : INK} loud={icon === 'speakerLoud'} />
    );
  return (
    <button
      type="button"
      className="ui-btn"
      aria-label={ariaLabel}
      onClick={onClick}
      style={{
        font: 'inherit',
        minWidth: 48,
        height: 48,
        padding: label ? '0 12px' : 0,
        border: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        flexShrink: 0,
        background: green ? '#2F6B45' : PAPER,
        color: green ? PAPER : INK,
        borderRadius: 16,
        fontSize: 22,
        fontWeight: 900,
        boxShadow: green ? '0 3px 0 #1F4A30' : BTN_SHADOW,
        ...style,
      }}
    >
      {glyph}
      {label}
    </button>
  );
}

const CTA_SIZES = {
  /** JBridge / JPicnic end-of-round buttons. */
  sm: { minHeight: 52, radius: 18, fontSize: 20, edge: 5 },
  /** JStaff overlay "Open my sticker". */
  md: { minHeight: 60, radius: 20, fontSize: 22, edge: 6 },
  /** JClefs / JReward. */
  lg: { minHeight: 64, radius: 22, fontSize: 24, edge: 6 },
  /** JMap "Play level 6". */
  xl: { minHeight: 68, radius: 24, fontSize: 26, edge: 7 },
  /** JTitle "Play". */
  hero: { minHeight: 84, radius: 28, fontSize: 34, edge: 8 },
} as const;

export function CtaButton({
  children,
  onClick,
  size = 'lg',
  variant = 'orange',
  icon,
  breathing,
  fontSize,
  ariaLabel,
  style,
}: {
  children: ReactNode;
  onClick?: () => void;
  size?: keyof typeof CTA_SIZES;
  variant?: 'orange' | 'green';
  icon?: 'play' | 'book';
  /** JMap/JTitle: breathing button + expanding orange ring. */
  breathing?: boolean;
  fontSize?: number;
  ariaLabel?: string;
  style?: CSSProperties;
}) {
  const s = CTA_SIZES[size];
  const green = variant === 'green';
  const hero = size === 'hero';
  const breathDur = hero ? '1.8s' : '2s';
  const btn = (
    <button
      type="button"
      className={breathing ? 'ui-btn amb' : 'ui-btn'}
      aria-label={ariaLabel}
      onClick={onClick}
      style={{
        font: 'inherit',
        position: 'relative',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: size === 'hero' ? 12 : 10,
        minHeight: s.minHeight,
        border: 0,
        borderRadius: s.radius,
        background: green ? '#2F6B45' : '#FF8A3D',
        color: green ? PAPER : INK,
        fontSize: fontSize ?? s.fontSize,
        fontWeight: 900,
        boxShadow: `0 ${s.edge}px 0 ${green ? '#1F4A30' : '#C25A16'}`,
        animation: breathing ? `ui-cta-breathe${hero ? '-hero' : ''} ${breathDur} ease-in-out infinite` : undefined,
        ...(breathing ? {} : style),
      }}
    >
      {icon === 'play' && <PlayIcon size={size === 'hero' ? 34 : 26} />}
      {icon === 'book' && <BookIcon />}
      {children}
    </button>
  );
  if (!breathing) return btn;
  return (
    <div style={{ position: 'relative', ...style }}>
      <div
        className="amb"
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: s.radius,
          border: '4px solid #FF8A3D',
          animation: `ui-cta-ring${hero ? '-hero' : ''} ${breathDur} ease-out infinite`,
        }}
      />
      {btn}
    </div>
  );
}

const PILL_SIZES = {
  /** JStaff "Feed Kiki again". */
  sm: { minHeight: 48, fontSize: 17, edge: 3, padding: '0 22px' },
  /** JEcho "Hear it again". */
  md: { minHeight: 48, fontSize: 17, edge: 3, padding: '0 20px' },
  /** JReward "Back to the jungle". */
  lg: { minHeight: 52, fontSize: 18, edge: 4, padding: '0 22px' },
} as const;

/** Secondary rounded pill button (paper or light green), optional speaker icon. */
export function PillButton({
  children,
  onClick,
  size = 'md',
  background = PAPER,
  icon,
  ariaLabel,
  style,
}: {
  children: ReactNode;
  onClick?: () => void;
  size?: keyof typeof PILL_SIZES;
  background?: string;
  icon?: 'speaker';
  ariaLabel?: string;
  style?: CSSProperties;
}) {
  const s = PILL_SIZES[size];
  return (
    <button
      type="button"
      className="ui-btn"
      aria-label={ariaLabel}
      onClick={onClick}
      style={{
        font: 'inherit',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        minHeight: s.minHeight,
        padding: s.padding,
        border: 0,
        borderRadius: 999,
        background,
        color: INK,
        fontSize: s.fontSize,
        fontWeight: 900,
        boxShadow: `0 ${s.edge}px 0 rgba(31,59,42,.18)`,
        ...style,
      }}
    >
      {icon === 'speaker' && <SpeakerIcon size={22} />}
      {children}
    </button>
  );
}

/** Two-way segmented pill (JStaff "Sol clef | Fa clef", JMap "Do Re Mi | C D E"). */
export function PillToggle<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  compact,
  style,
}: {
  options: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  ariaLabel: string;
  /** JMap uses 12px side padding, JStaff 14px. */
  compact?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      style={{ display: 'flex', background: PAPER, borderRadius: 999, padding: 4, gap: 2, boxShadow: BTN_SHADOW, ...style }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            className="ui-btn"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            style={{
              font: 'inherit',
              fontWeight: 900,
              fontSize: 15,
              border: 0,
              borderRadius: 999,
              padding: compact ? '6px 12px' : '6px 14px',
              minHeight: 40,
              background: on ? '#2F6B45' : 'transparent',
              color: on ? PAPER : INK,
              transition: 'background .25s ease, color .25s ease',
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Small bits ---------- */

/** JStaff top-right progress: 12px dots, orange when filled; the newest filled dot bumps on `bumpKey` change. */
export function ProgressDots({
  total,
  filled,
  bumpKey,
  fillDelay = '.62s',
  ariaLabel,
}: {
  total: number;
  filled: number;
  /** Change to replay the bump on the last filled dot (0/undefined = no bump). */
  bumpKey?: number;
  /** Background transition delay — the board waits for the star to land. */
  fillDelay?: string;
  ariaLabel?: string;
}) {
  return (
    <div role="img" style={{ display: 'flex', gap: 4 }} aria-label={ariaLabel ?? `${filled} of ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        const bump = !!bumpKey && i === filled - 1;
        return (
          <div
            key={bump ? `${i}-${bumpKey}` : i}
            style={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              background: i < filled ? '#FF8A3D' : '#D9CFB2',
              transition: `background .2s ease ${fillDelay}`,
              animation: bump ? uiAnim.dot : 'none',
            }}
          />
        );
      })}
    </div>
  );
}

/** JStaff/JunglePlay speech bubble (tail bottom-left). Pops on `popKey` change; pass `animation` to override. */
export function SpeechBubble({
  children,
  popKey,
  animation,
  style,
}: {
  children: ReactNode;
  popKey?: string | number;
  animation?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      key={popKey}
      aria-live="polite"
      style={{
        flex: 1,
        background: PAPER,
        borderRadius: '20px 20px 20px 4px',
        padding: '12px 14px',
        fontSize: 20,
        fontWeight: 900,
        boxShadow: '0 4px 0 rgba(31,59,42,.15)',
        transformOrigin: '0% 100%',
        animation: animation ?? (popKey !== undefined ? uiAnim.pop : 'none'),
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** "Sol!" pill in the note color (JStaff), placed by the caller. */
export function NoteTag({
  pitch,
  children,
  color,
  animation = 'ui-pop .3s cubic-bezier(.3,1.6,.5,1) .05s both',
  style,
}: {
  pitch?: Pitch;
  children: ReactNode;
  color?: string;
  animation?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        background: color ?? (pitch ? noteOf(pitch).color : '#FFC940'),
        color: INK,
        borderRadius: 999,
        padding: '2px 12px',
        fontSize: 18,
        fontWeight: 900,
        boxShadow: '0 3px 0 rgba(31,59,42,.2)',
        whiteSpace: 'nowrap',
        animation,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** JClefs "High notes · birds" chip. */
export function Chip({ children, background = '#CFE8B8', style }: { children: ReactNode; background?: string; style?: CSSProperties }) {
  return (
    <div style={{ fontSize: 14, fontWeight: 800, background, borderRadius: 999, padding: '4px 10px', ...style }}>{children}</div>
  );
}
