import type { CSSProperties } from 'react';
import './characters.css';

/** Absolute position helpers: screens pass left/top (and optionally delay) via `style`. */
interface CritterProps {
  style?: CSSProperties;
  className?: string;
}

const abs: CSSProperties = { position: 'absolute', pointerEvents: 'none' };

export type FlutterPath = 'map1' | 'map2' | 'staff' | 'none';
const FLUTTER: Record<Exclude<FlutterPath, 'none'>, string> = {
  map1: 'ch-flutter 11s ease-in-out infinite',
  map2: 'ch-flutter2 13s ease-in-out -4s infinite',
  staff: 'ch-flutter-staff 9s ease-in-out infinite',
};

/** JMap / JStaff butterfly: two wing divs flapping (scaleX) while drifting along a flutter loop. */
export function Butterfly({
  color = '#FF9F1C', wing = 11, flap = 0.32, path = 'map1', style, className,
}: CritterProps & { color?: string; wing?: number; flap?: number; path?: FlutterPath }) {
  const h = Math.round(wing * (13 / 11));
  const w: CSSProperties = { width: wing, height: h, background: color };
  return (
    <div className={`amb ${className ?? ''}`} aria-hidden="true" style={{ ...abs, animation: path === 'none' ? undefined : FLUTTER[path], ...style }}>
      <div className="amb" style={{ display: 'flex', gap: 1, animation: `ch-flap ${flap}s ease-in-out infinite` }}>
        <div style={{ ...w, borderRadius: '60% 40% 50% 50%' }} />
        <div style={{ ...w, borderRadius: '40% 60% 50% 50%' }} />
      </div>
    </div>
  );
}

/** JMap firefly: 6px glow dot pulsing opacity. */
export function Firefly({ duration = 2.6, style, className }: CritterProps & { duration?: number }) {
  return (
    <div
      className={`amb ${className ?? ''}`}
      aria-hidden="true"
      style={{
        ...abs, width: 6, height: 6, borderRadius: '50%', background: '#FFE9A8',
        boxShadow: '0 0 8px 2px rgba(255,233,168,.9)', animation: `ch-glow ${duration}s ease-in-out infinite`, ...style,
      }}
    />
  );
}

/** JBridge dragonfly fly-by across a ~400px wide area (6s, starts after 1s). */
export function Dragonfly({ fly = true, style, className }: CritterProps & { fly?: boolean }) {
  return (
    <div className={`amb ${className ?? ''}`} aria-hidden="true" style={{ ...abs, animation: fly ? 'ch-flyby 6s linear 1s infinite' : undefined, ...style }}>
      <div style={{ position: 'relative', width: 26, height: 10 }}>
        <div style={{ position: 'absolute', left: 4, top: 4, width: 22, height: 4, borderRadius: 4, background: '#4D96FF' }} />
        <div className="amb" style={{ position: 'absolute', left: 8, top: -6, width: 8, height: 10, borderRadius: '50%', background: 'rgba(255,253,246,.85)', animation: 'ch-flap-y .12s linear infinite' }} />
      </div>
    </div>
  );
}

/** JPicnic ants: a line of 3-dot ants marching left→right across 400px. Parent should clip (overflow hidden). */
export function Ants({ count = 5, style, className }: CritterProps & { count?: number }) {
  const dot = (d: number): CSSProperties => ({ width: d, height: d, borderRadius: '50%', background: '#1F3B2A' });
  return (
    <div className={`amb ${className ?? ''}`} aria-hidden="true" style={{ display: 'flex', gap: 10, animation: 'ch-march 14s linear infinite', pointerEvents: 'none', ...style }}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="amb" style={{ display: 'flex', gap: 1, animation: `ch-step .3s ease-in-out ${(-i * 0.1).toFixed(1)}s infinite` }}>
          <div style={dot(5)} />
          <div style={dot(6)} />
          <div style={dot(5)} />
        </div>
      ))}
    </div>
  );
}

/** JBridge lily pad (notched, #4E9A5E) bobbing. `big` = the 32×18 notched pad, else 28×16 plain. */
export function LilyPad({ big = true, duration = 3, delay = 0, style, className }: CritterProps & { big?: boolean; duration?: number; delay?: number }) {
  const w = big ? 34 : 28;
  const h = big ? 20 : 16;
  return (
    <svg
      className={`amb ${className ?? ''}`}
      aria-hidden="true"
      width={w}
      height={h}
      viewBox={big ? '0 -10 34 20' : '0 -8 28 16'}
      style={{ ...abs, overflow: 'visible', transformOrigin: '50% 50%', animation: `ch-bob ${duration}s ease-in-out ${delay}s infinite`, ...style }}
    >
      <path d={big ? 'M0 0 a16 9 0 1 0 32 0 a16 9 0 1 0 -32 0 Z M16 0 L32 -4 L30 4 Z' : 'M0 0 a14 8 0 1 0 28 0 a14 8 0 1 0 -28 0 Z'} fill="#4E9A5E" />
    </svg>
  );
}

/** JTitle fly-by parrot (64×50) with flapping wing. `fly` runs the 7s screen-crossing loop. */
export function KikiFlying({ fly = true, style, className }: CritterProps & { fly?: boolean }) {
  return (
    <div className={`amb ${className ?? ''}`} aria-hidden="true" style={{ ...abs, animation: fly ? 'ch-flyby-kiki 7s linear 1s infinite' : undefined, ...style }}>
      <svg width="64" height="50" viewBox="0 0 64 50">
        <g className="amb" style={{ transformOrigin: '30px 22px', animation: 'ch-flap-rot .3s ease-in-out infinite' }}>
          <path d="M30 22 C20 4 6 6 4 14 C14 16 22 20 30 22 Z" fill="#4D96FF" />
        </g>
        <ellipse cx="34" cy="28" rx="18" ry="12" fill="#FF6B6B" />
        <circle cx="46" cy="24" r="4" fill="#FFFDF6" />
        <circle cx="47" cy="24" r="2" fill="#1F3B2A" />
        <path d="M52 26 L60 28 L52 32 Z" fill="#FF8A3D" />
        <path d="M16 32 L4 40 L18 36 Z" fill="#3DDC84" />
      </svg>
    </div>
  );
}
