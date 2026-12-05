import { forwardRef, type ReactNode } from 'react';
import { noteName, noteOf, type Notation, type Pitch } from '../../core/notes';
import { uiAnim } from '../../ui';
import './chordPicnic.css';

const ANTS = [0, 1, 2, 3, 4];

/** JPicnic blanket: perspective checker blanket, marching ants, one seat per chord note. */
export const PicnicScene = forwardRef<
  HTMLDivElement,
  {
    seats: Pitch[];
    hit: Pitch[];
    /** Friends currently dropping in (staggered by order). */
    dropping: Pitch[];
    party: boolean;
    notation: Notation;
    /** Short phones: the scene gives up 40px of sky above the blanket. */
    compact?: boolean;
    /** Hide seat labels until the answer is known (hear-and-pick levels). */
    hideLabels?: boolean;
    /** Centered in the sky above the seats (progress dots). */
    overlay?: ReactNode;
  }
>(function PicnicScene({ seats, hit, dropping, party, notation, compact, hideLabels, overlay }, ref) {
  const lift = compact ? 28 : 0;
  return (
    <div ref={ref} data-testid="picnic-scene" style={{ position: 'relative', height: 230 - lift, flexShrink: 0 }}>
      <div
        style={{
          position: 'absolute',
          left: 20,
          right: 20,
          top: 70 - lift,
          height: 140,
          borderRadius: 26,
          transform: 'perspective(500px) rotateX(35deg)',
          backgroundColor: '#FF8A3D',
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(255,253,246,.55) 0 22px, transparent 22px 44px), repeating-linear-gradient(0deg, rgba(255,253,246,.55) 0 22px, transparent 22px 44px)',
          boxShadow: '0 10px 0 rgba(31,59,42,.15)',
        }}
      />
      <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: 206 - lift, height: 14, overflow: 'hidden' }}>
        <div className="amb" style={{ display: 'flex', gap: 10, animation: 'picnic-march 14s linear infinite' }}>
          {ANTS.map((i) => (
            <div
              key={i}
              className="amb"
              style={{ display: 'flex', gap: 1, animation: `picnic-step .3s ease-in-out ${(-i * 0.1).toFixed(1)}s infinite` }}
            >
              <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#1F3B2A' }} />
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#1F3B2A' }} />
              <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#1F3B2A' }} />
            </div>
          ))}
        </div>
      </div>
      {overlay && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: compact ? 0 : 8, display: 'flex', justifyContent: 'center' }}>{overlay}</div>
      )}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 40 - lift, display: 'flex', justifyContent: 'space-around' }}>
        {seats.map((p, i) => {
          const n = noteOf(p);
          const on = hit.includes(p);
          const bd = `${(-i * 0.7).toFixed(1)}s`;
          const di = dropping.indexOf(p);
          const anim = party
            ? `picnic-party .6s ease-in-out ${(i * 0.08).toFixed(2)}s 2 both`
            : di >= 0
              ? `picnic-drop .55s cubic-bezier(.3,.8,.4,1) ${(di * 0.15).toFixed(2)}s both`
              : 'none';
          const label = hideLabels && !on ? '?' : noteName(n.id, notation);
          return (
            <div
              key={`${i}-${p}`}
              data-testid="picnic-seat"
              data-on={on || undefined}
              style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}
            >
              <div style={{ position: 'relative', width: 84, height: 84 }}>
                {!on && (
                  <div
                    className="amb"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: '50%',
                      border: '3px dashed #FFFDF6',
                      boxSizing: 'border-box',
                      animation: uiAnim.dashpulse,
                    }}
                  />
                )}
                {on && (
                  <div style={{ position: 'absolute', inset: 0, transformOrigin: '50% 100%', animation: anim }}>
                    <div
                      className="amb"
                      style={{
                        width: 84,
                        height: 84,
                        borderRadius: '50%',
                        background: n.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 10,
                        boxShadow: 'inset 0 -6px 0 rgba(0,0,0,.12), 0 6px 0 rgba(31,59,42,.2)',
                        transformOrigin: '50% 100%',
                        animation: `picnic-breathe 2.6s ease-in-out ${bd} infinite`,
                      }}
                    >
                      <div className="amb" style={{ width: 11, height: 11, borderRadius: '50%', background: '#1F3B2A', animation: `picnic-blink 3.6s ${bd} infinite` }} />
                      <div className="amb" style={{ width: 11, height: 11, borderRadius: '50%', background: '#1F3B2A', animation: `picnic-blink 3.6s ${bd} infinite` }} />
                    </div>
                  </div>
                )}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 30,
                    top: -6,
                    fontSize: 24,
                    color: '#FF5A5F',
                    opacity: 0,
                    animation: party ? `picnic-heart 1.4s ease-out ${(0.3 + i * 0.15).toFixed(2)}s both` : 'none',
                  }}
                >
                  ♥
                </div>
              </div>
              <div style={{ background: '#FFFDF6', borderRadius: 999, padding: '2px 12px', fontSize: 16, fontWeight: 900 }}>{label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
