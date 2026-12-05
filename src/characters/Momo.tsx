import type { CharacterProps } from './types';
import { Rig, lookTransform, useBlinkStyle, type RigSpec } from './Rig';

// Art: JRain.dc.html Momo face (44px head #C79A6B, muzzle #F1D3B0, ears r8). The board draws no mouth;
// a small one pops in only while talking/eating.
const spec: RigSpec = {
  id: 'ch-momo', viewBox: '-6 2 56 44', nativeW: 56, nativeH: 44,
  label: 'Momo the monkey', happy: 'ch-a-chirp', celebrate: 'ch-a-party',
};

export function Momo(props: CharacterProps) {
  const { lookX = 0, lookY = 0 } = props;
  const blink = useBlinkStyle();
  return (
    <Rig spec={spec} props={props}>
      <circle cx="2" cy="20" r="8" fill="#C79A6B" />
      <circle cx="42" cy="20" r="8" fill="#C79A6B" />
      <circle cx="22" cy="24" r="22" fill="#C79A6B" />
      <circle cx="22" cy="28" r="14" fill="#F1D3B0" />
      <g className="ch-look" style={lookTransform(lookX, lookY, 1.5, 1.2)}>
        <g className="ch-blink amb" style={blink}>
          <circle cx="16" cy="24" r="3" fill="#1F3B2A" />
          <circle cx="28" cy="24" r="3" fill="#1F3B2A" />
        </g>
      </g>
      <ellipse className="ch-mouth-pop amb" cx="22" cy="34" rx="4" ry="3" fill="#7A2E1A" />
    </Rig>
  );
}
