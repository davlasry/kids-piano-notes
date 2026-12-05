import type { CharacterProps } from './types';
import { Rig, lookTransform, useBlinkStyle, type RigSpec } from './Rig';

// Art: JunglePlay.dc.html Leo (120px mane #E08A1E, 88px face #FFB547, 11px eyes 18px apart,
// 26px mouth #7A2E1A: 10px tall idle, 20px when fed), redrawn from divs as SVG.
const spec: RigSpec = {
  id: 'ch-leo', viewBox: '0 0 120 126', nativeW: 120, nativeH: 126,
  label: 'Leo the lion', happy: 'ch-a-chirp', celebrate: 'ch-a-party',
};

// CSS border-radius 0 0 14px 14px on a 26×10 / 26×20 box, clamped as the browser does.
const MOUTH_SMALL = 'M47 64.5 H73 A10 10 0 0 1 63 74.5 H57 A10 10 0 0 1 47 64.5 Z';
const MOUTH_BIG = 'M47 59.5 H73 V66.5 A13 13 0 0 1 60 79.5 A13 13 0 0 1 47 66.5 Z';

export function Leo(props: CharacterProps) {
  const { state = 'idle', lookX = 0, lookY = 0 } = props;
  const blink = useBlinkStyle();
  // Flex column in the board recenters eyes+mouth when the mouth grows.
  const big = state === 'happy' || state === 'celebrate' || state === 'eat';
  const eyeY = big ? 46 : 51;
  return (
    <Rig spec={spec} props={props}>
      <circle cx="60" cy="66" r="60" fill="rgba(31,59,42,0.18)" />
      <circle cx="60" cy="60" r="60" fill="#E08A1E" />
      <circle cx="60" cy="60" r="44" fill="#FFB547" />
      <g className="ch-look" style={lookTransform(lookX, lookY, 3, 2)}>
        <g className="ch-blink amb" style={blink}>
          <circle cx="45.5" cy={eyeY} r="5.5" fill="#1F3B2A" />
          <circle cx="74.5" cy={eyeY} r="5.5" fill="#1F3B2A" />
        </g>
      </g>
      <path className="ch-mouth amb" d={big ? MOUTH_BIG : MOUTH_SMALL} fill="#7A2E1A" />
    </Rig>
  );
}
