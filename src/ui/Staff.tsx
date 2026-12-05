import type { CSSProperties, ReactNode } from 'react';
import type { StaffNote, StaffProps } from './types';
import {
  LINE_GAP,
  ledgerYs,
  resolveGeometry,
  staffNoteX,
  staffY,
  stemUp,
  type StaffGeometry,
  type StaffPreset,
} from './staffGeometry';
import { uiAnim } from './anim';

const INK = '#1F3B2A';
const DEFAULT_PRESET: Record<StaffProps['layout'], StaffPreset> = { single: 'kiki', sequence: 'bridge', chord: 'picnic' };

export type StaffExtraProps = {
  /** Board geometry; defaults by layout (single→kiki, sequence→bridge, chord→picnic). */
  geometry?: StaffGeometry | StaffPreset;
  /** Hide the clef glyph (e.g. when a mode draws its own). */
  hideClef?: boolean;
  style?: CSSProperties;
  /** Extra svg content drawn above the notes, in staff coordinates. */
  children?: ReactNode;
};

const groupStyle = (animation?: string): CSSProperties => ({
  transformBox: 'fill-box',
  transformOrigin: 'center',
  animation: animation ?? 'none',
});

function Head({ x, y, g, fill }: { x: number; y: number; g: StaffGeometry; fill?: string }) {
  return (
    <ellipse
      cx={x}
      cy={y}
      rx={g.rx}
      ry={g.ry}
      transform={`rotate(-20 ${x} ${y})`}
      fill={fill ?? INK}
      stroke={INK}
      strokeWidth={2.5}
      style={{ transition: 'fill .2s ease' }}
    />
  );
}

function Ledgers({ x, ys, half }: { x: number; ys: number[]; half: number }) {
  return (
    <>
      {ys.map((ly) => (
        <line key={ly} x1={x - half} y1={ly} x2={x + half} y2={ly} stroke={INK} strokeWidth={2} />
      ))}
    </>
  );
}

export function Staff({
  clef,
  width,
  height,
  notes,
  layout,
  bandPitch,
  bandColor = '#2EC4B6',
  ariaLabel,
  geometry,
  hideClef,
  style,
  children,
}: StaffProps & StaffExtraProps) {
  const g = resolveGeometry(geometry ?? DEFAULT_PRESET[layout]);
  const x1 = g.lineInset;
  const x2 = width - g.lineInset;
  const lineYs = [0, 1, 2, 3, 4].map((i) => g.topLine + i * LINE_GAP);
  const y = (n: StaffNote) => staffY(clef, n.pitch, g);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={ariaLabel}
      style={{ overflow: 'visible', maxWidth: '100%', height: 'auto', ...style }}
    >
      {layout === 'sequence' &&
        notes.map((n, i) =>
          n.highlight ? (
            <rect
              key={`box${i}`}
              className="amb"
              x={staffNoteX(layout, i, notes.length, g, width) - 20}
              y={g.topLine - 18}
              width={40}
              height={4 * LINE_GAP + 48}
              rx={12}
              fill="#FFE9A8"
              style={{ animation: uiAnim.glowbox }}
            />
          ) : null,
        )}
      {bandPitch && (
        <rect x={0} y={staffY(clef, bandPitch, g) - 6} width={width} height={12} rx={6} fill={bandColor} opacity={0.35} />
      )}
      <g stroke={INK} strokeWidth={2}>
        {lineYs.map((ly) => (
          <line key={ly} x1={x1} y1={ly} x2={x2} y2={ly} />
        ))}
      </g>
      {!hideClef &&
        (clef === 'treble' ? (
          <text x={g.trebleClef.x} y={g.topLine + 72} fontSize={g.trebleClef.size} fontFamily="'Noto Music', serif" fill={INK}>
            𝄞
          </text>
        ) : (
          <text x={g.bassClef.x} y={g.topLine + 50} fontSize={g.bassClef.size} fontFamily="'Noto Music', serif" fill={INK}>
            𝄢
          </text>
        ))}

      {layout === 'chord' ? <Chord notes={notes} g={g} y={y} /> : null}
      {layout !== 'chord' &&
        notes.map((n, i) => {
          const x = staffNoteX(layout, i, notes.length, g, width);
          const ny = y(n);
          const up = stemUp(ny, g);
          return (
            <g key={`${i}-${n.pitch}`} style={groupStyle(n.animation)}>
              <Ledgers x={x} ys={ledgerYs(ny, g)} half={g.ledgerHalf} />
              <Head x={x} y={ny} g={g} fill={n.fill} />
              {g.stem && (
                <line
                  x1={up ? x + g.stem.dx : x - g.stem.dx}
                  y1={ny}
                  x2={up ? x + g.stem.dx : x - g.stem.dx}
                  y2={up ? ny - g.stem.len : ny + g.stem.len}
                  stroke={INK}
                  strokeWidth={2.5}
                />
              )}
            </g>
          );
        })}
      {children}
    </svg>
  );
}

function Chord({ notes, g, y }: { notes: StaffNote[]; g: StaffGeometry; y: (n: StaffNote) => number }) {
  if (notes.length === 0) return null;
  const x = g.noteX;
  const ys = notes.map(y);
  const lo = Math.max(...ys);
  const hi = Math.min(...ys);
  const ledgers = [...new Set(ys.flatMap((ny) => ledgerYs(ny, g)))];
  const up = stemUp((lo + hi) / 2, g);
  return (
    <>
      <Ledgers x={x} ys={ledgers} half={g.ledgerHalf} />
      {notes.map((n, i) => (
        <g key={`${i}-${n.pitch}`} style={groupStyle(n.animation)}>
          <Head x={x} y={ys[i]!} g={g} fill={n.fill} />
        </g>
      ))}
      {g.stem && (
        <line
          x1={up ? x + g.stem.dx : x - g.stem.dx}
          y1={up ? lo : hi}
          x2={up ? x + g.stem.dx : x - g.stem.dx}
          y2={up ? hi - g.stem.len : lo + g.stem.len}
          stroke={INK}
          strokeWidth={2.5}
        />
      )}
    </>
  );
}
