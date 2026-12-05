import './ui.css';

const svgStyle = { position: 'absolute', left: 0, top: 0, width: '100%', height: 'auto', pointerEvents: 'none' } as const;

function Butterfly({ left, top, anim, flap, size, color }: { left: number; top: number; anim: string; flap: string; size: [number, number]; color: string }) {
  const wing = (r: string) => <div style={{ width: size[0], height: size[1], borderRadius: r, background: color }} />;
  return (
    <div className="amb" aria-hidden="true" style={{ position: 'absolute', left, top, animation: anim, pointerEvents: 'none' }}>
      <div className="amb" style={{ display: 'flex', gap: 1, animation: flap }}>
        {wing('60% 40% 50% 50%')}
        {wing('40% 60% 50% 50%')}
      </div>
    </div>
  );
}

/**
 * Light-green top band with swaying leaves, per board ('map' adds the JMap bottom hills). Absolutely positioned: place as the first
 * child of a `position: relative` Stage. Scales with width (designed at 390).
 */
export function JungleTop({ variant = 'staff', butterfly = true }: { variant?: 'staff' | 'echo' | 'map'; butterfly?: boolean }) {
  if (variant === 'echo') {
    return (
      <svg aria-hidden="true" viewBox="0 0 390 260" style={svgStyle}>
        <path d="M-10 0 H400 V150 C320 190 250 130 180 170 C110 210 50 160 -10 190 Z" fill="#CFE8B8" />
        <g className="amb" style={{ transformOrigin: '200px 0px', animation: 'ui-sway2 4s ease-in-out infinite' }}>
          <path d="M40 210 H360" stroke="#C79A6B" strokeWidth={12} strokeLinecap="round" />
          <path d="M60 210 V0 M340 210 V0" stroke="#4E9A5E" strokeWidth={3} />
        </g>
      </svg>
    );
  }
  if (variant === 'map') {
    return (
      <>
        <svg aria-hidden="true" viewBox="0 0 390 440" style={svgStyle}>
          <path d="M-20 0 H410 V150 C320 190 250 120 170 160 C90 200 40 150 -20 190 Z" fill="#CFE8B8" />
          <g fill="#2F6B45">
            <g className="amb" style={{ transformOrigin: '0px 265px', animation: 'ui-sway5 5s ease-in-out infinite' }}>
              <path d="M0 260 C30 230 70 230 90 250 C60 270 30 275 0 260 Z" />
            </g>
            <g className="amb" style={{ transformOrigin: '0px 300px', animation: 'ui-sway5 6s ease-in-out -1s infinite' }}>
              <path d="M0 300 C25 280 55 285 70 300 C45 315 20 315 0 300 Z" />
            </g>
            <g className="amb" style={{ transformOrigin: '390px 380px', animation: 'ui-sway5 5.5s ease-in-out -2s infinite' }}>
              <path d="M390 380 C360 350 320 350 300 370 C330 390 360 395 390 380 Z" />
            </g>
            <g className="amb" style={{ transformOrigin: '390px 420px', animation: 'ui-sway5 4.8s ease-in-out -3s infinite' }}>
              <path d="M390 420 C365 400 335 405 320 420 C345 435 370 435 390 420 Z" />
            </g>
          </g>
        </svg>
        {/* Hills hug the bottom edge so taller/shorter phones keep the board's ground line. */}
        <svg aria-hidden="true" viewBox="0 520 390 324" style={{ ...svgStyle, top: 'auto', bottom: 0 }}>
          <path d="M-20 844 V560 C60 520 120 600 200 560 C280 520 330 580 410 540 V844 Z" fill="#8CC77A" />
          <path d="M-20 844 V690 C80 650 150 720 230 680 C300 650 350 700 410 680 V844 Z" fill="#4E9A5E" />
        </svg>
        {butterfly && (
          <>
            <Butterfly left={120} top={230} anim="ui-flutter-map 11s ease-in-out infinite" flap="ui-flap .32s ease-in-out infinite" size={[11, 13]} color="#FF9F1C" />
            <Butterfly left={300} top={560} anim="ui-flutter-map2 13s ease-in-out -4s infinite" flap="ui-flap .28s ease-in-out infinite" size={[9, 11]} color="#9B5DE5" />
          </>
        )}
      </>
    );
  }
  return (
    <>
      <svg aria-hidden="true" viewBox="0 0 390 220" style={svgStyle}>
        <path d="M-10 0 H400 V90 C320 120 260 70 190 100 C120 130 60 90 -10 120 Z" fill="#CFE8B8" />
        <g className="amb" style={{ transformOrigin: '380px 0px', animation: 'ui-sway4 5s ease-in-out infinite' }}>
          <path d="M380 0 C340 40 330 90 350 130 C380 100 392 50 380 0 Z" fill="#8CC77A" />
          <path d="M380 0 C360 60 352 95 350 130" stroke="#4E9A5E" strokeWidth={3} fill="none" />
        </g>
        <g className="amb" style={{ transformOrigin: '10px 0px', animation: 'ui-sway4 6s ease-in-out -2s infinite' }}>
          <path d="M10 0 C40 30 46 70 30 104 C6 80 0 40 10 0 Z" fill="#8CC77A" />
        </g>
      </svg>
      {butterfly && (
        <Butterfly left={150} top={150} anim="ui-flutter 9s ease-in-out infinite" flap="ui-flap .35s ease-in-out infinite" size={[10, 12]} color="#FF9F1C" />
      )}
    </>
  );
}
