import type { CharacterProps } from './types';
import { Rig, lookTransform, useBlinkStyle, type RigSpec } from './Rig';

// Art: JBridge.dc.html frog (44×36), same in FXKit hop card.
const spec: RigSpec = {
  id: 'ch-frog', viewBox: '0 0 44 36', nativeW: 44, nativeH: 36,
  label: 'Frog', happy: 'ch-a-hop', celebrate: 'ch-a-victory',
};

export function Frog(props: CharacterProps) {
  const { lookX = 0, lookY = 0 } = props;
  const blink = useBlinkStyle();
  return (
    <Rig spec={spec} props={props}>
      <ellipse cx="22" cy="24" rx="20" ry="12" fill="#3DDC84" />
      <circle cx="12" cy="10" r="8" fill="#3DDC84" />
      <circle cx="32" cy="10" r="8" fill="#3DDC84" />
      <circle cx="12" cy="10" r="4" fill="#FFFDF6" />
      <circle cx="32" cy="10" r="4" fill="#FFFDF6" />
      <g className="ch-look" style={lookTransform(lookX, lookY, 1.5, 1.5)}>
        <g className="ch-blink amb" style={blink}>
          <circle cx="13" cy="10" r="2" fill="#1F3B2A" />
          <circle cx="33" cy="10" r="2" fill="#1F3B2A" />
        </g>
      </g>
      <path d="M14 26 C20 30 26 30 30 26" stroke="#1F3B2A" strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse className="ch-mouth-pop amb" cx="22" cy="29" rx="4" ry="2.5" fill="#7A2E1A" />
    </Rig>
  );
}
