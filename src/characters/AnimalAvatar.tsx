import { useState, type CSSProperties } from 'react';
import type { AnimalId } from './types';
import { ANIMALS } from './animals';
import './characters.css';

export interface AnimalAvatarProps {
  animal: AnimalId;
  /** Circle diameter in px (boards: 40 map, 60 home, 70–84 kit/picnic). */
  size?: number;
  /** Inset bottom shadow (JungleHome / picnic style). */
  inset?: boolean;
  /** Tap: boings (kp-boing) and calls this. Without it the avatar is decorative. */
  onClick?: () => void;
  className?: string;
  style?: CSSProperties;
  'aria-label'?: string;
}

// Eye size/gap follow the boards: 40→7/6, 60→10/8, 84→11/10.
function eyeMetrics(size: number) {
  const eye = size <= 60 ? 7 + (size - 40) * 0.15 : 10 + (size - 60) / 24;
  const gap = size <= 60 ? 6 + (size - 40) * 0.1 : 8 + (size - 60) / 12;
  return { eye: Math.max(3, Math.round(eye)), gap: Math.max(2, Math.round(gap)) };
}

export function AnimalAvatar({ animal, size = 40, inset = false, onClick, className, style, ...rest }: AnimalAvatarProps) {
  const [boing, setBoing] = useState(0);
  const { eye, gap } = eyeMetrics(size);
  const info = ANIMALS[animal];
  const face: CSSProperties = {
    width: size, height: size, borderRadius: '50%', background: info.color,
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap,
    boxShadow: inset ? `inset 0 -${Math.round(size / 12)}px 0 rgba(0,0,0,.12)` : undefined,
    transformOrigin: '50% 100%',
    animation: boing ? 'ch-boing .45s cubic-bezier(.3,.7,.4,1) both' : undefined,
  };
  const dot: CSSProperties = { width: eye, height: eye, borderRadius: '50%', background: '#1F3B2A' };
  const inner = (
    <div key={boing} style={face}>
      <div style={dot} />
      <div style={dot} />
    </div>
  );
  if (!onClick) {
    return <div className={className} style={style} role="img" aria-label={rest['aria-label'] ?? info.fullName}>{inner}</div>;
  }
  return (
    <button
      type="button"
      className={className}
      aria-label={rest['aria-label'] ?? info.fullName}
      style={{ font: 'inherit', border: 0, padding: 0, background: 'transparent', cursor: 'pointer', minWidth: 48, minHeight: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', ...style }}
      onClick={() => { setBoing((b) => b + 1); onClick(); }}
    >
      {inner}
    </button>
  );
}
