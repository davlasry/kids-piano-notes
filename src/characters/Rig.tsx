import { useState, type CSSProperties, type ReactNode } from 'react';
import type { CharacterProps, CharacterState } from './types';
import './characters.css';

export type ActionClass = 'ch-a-chirp' | 'ch-a-hop' | 'ch-a-tilt' | 'ch-a-dance' | 'ch-a-victory' | 'ch-a-party';

export interface RigSpec {
  /** CSS modifier, e.g. 'ch-kiki'. */
  id: string;
  viewBox: string;
  /** Size the board draws the art at; animation px offsets are scaled from it. */
  nativeW: number;
  nativeH: number;
  label: string;
  happy: ActionClass;
  celebrate: ActionClass;
}

const LOOPING: ReadonlySet<CharacterState> = new Set(['celebrate']);

function actionClass(spec: RigSpec, state: CharacterState): string {
  if (state === 'happy') return spec.happy;
  if (state === 'hmm') return 'ch-a-tilt';
  if (state === 'celebrate') return spec.celebrate;
  return '';
}

/** Random blink cadence (3–6 s) so a group of animals never blinks in sync. */
export function useBlinkStyle(): CSSProperties {
  const [s] = useState(() => {
    const dur = 3 + Math.random() * 3;
    return { '--blink': `${dur.toFixed(2)}s`, '--blink-delay': `${(-Math.random() * dur).toFixed(2)}s` } as CSSProperties;
  });
  return s;
}

export function lookTransform(lookX: number, lookY: number, rx: number, ry: number): CSSProperties {
  const cx = Math.max(-1, Math.min(1, lookX));
  const cy = Math.max(-1, Math.min(1, lookY));
  return { transform: `translate(${(cx * rx).toFixed(2)}px, ${(cy * ry).toFixed(2)}px)` };
}

export function Rig({ spec, props, children }: { spec: RigSpec; props: CharacterProps; children: ReactNode }) {
  const { state = 'idle', size = spec.nativeW, pulse = 0, onClick, className } = props;
  const label = props['aria-label'] ?? spec.label;
  const h = (size * spec.nativeH) / spec.nativeW;
  const act = actionClass(spec, state);
  const style = { width: size, height: h, '--s': (size / spec.nativeW).toFixed(3) } as CSSProperties;
  const cls = `ch ${spec.id}${className ? ' ' + className : ''}`;

  const body = (
    <div key={`${state}:${pulse}`} className={`ch-act ${act}${LOOPING.has(state) ? ' amb' : ''}`}>
      <div className="ch-breathe amb">
        <svg viewBox={spec.viewBox} aria-hidden="true">
          {children}
        </svg>
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button type="button" className={cls} style={style} data-state={state} aria-label={label} onClick={onClick}>
        {body}
      </button>
    );
  }
  return (
    <div className={cls} style={style} data-state={state} role="img" aria-label={label}>
      {body}
    </div>
  );
}
