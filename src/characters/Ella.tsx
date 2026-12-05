import { useId } from 'react';
import type { CharacterProps } from './types';
import { Rig, lookTransform, useBlinkStyle, type RigSpec } from './Rig';

// Boards only show Ella as the map/home avatar (#B7C4D9 circle, two ink eyes, inset bottom shadow).
// In-game version keeps that head and adds ears + trunk in the same flat fill and shadow tone.
const spec: RigSpec = {
  id: 'ch-ella', viewBox: '-6 14 132 100', nativeW: 132, nativeH: 100,
  label: 'Ella the elephant', happy: 'ch-a-chirp', celebrate: 'ch-a-party',
};

const SHADE = 'rgba(0,0,0,0.12)';

export function Ella(props: CharacterProps) {
  const { lookX = 0, lookY = 0 } = props;
  const blink = useBlinkStyle();
  const clip = useId();
  return (
    <Rig spec={spec} props={props}>
      <circle cx="20" cy="54" r="26" fill="#B7C4D9" />
      <circle cx="100" cy="54" r="26" fill="#B7C4D9" />
      <circle cx="22" cy="56" r="17" fill={SHADE} />
      <circle cx="98" cy="56" r="17" fill={SHADE} />
      <clipPath id={clip}>
        <circle cx="60" cy="56" r="40" />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <circle cx="60" cy="56" r="40" fill="#B7C4D9" />
        <circle cx="60" cy="56" r="40" fill={SHADE} />
        <circle cx="60" cy="50" r="40" fill="#B7C4D9" />
      </g>
      <ellipse className="ch-mouth-pop amb" cx="76" cy="80" rx="5" ry="4" fill="#7A2E1A" />
      <path d="M51 66 C51 84 49 100 58 107 C66 113 77 108 73 100 C70 95 64 98 63 91 C62 84 64 76 66 66 Z" fill="#B7C4D9" />
      <path d="M58 107 C66 113 77 108 73 100 C70 95 64 98 63 91 C62 100 60 104 58 107 Z" fill={SHADE} />
      <g className="ch-look" style={lookTransform(lookX, lookY, 3, 2)}>
        <g className="ch-blink amb" style={blink}>
          <circle cx="46" cy="50" r="6" fill="#1F3B2A" />
          <circle cx="74" cy="50" r="6" fill="#1F3B2A" />
        </g>
      </g>
    </Rig>
  );
}
