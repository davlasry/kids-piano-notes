import type { CharacterProps } from './types';
import { Rig, lookTransform, useBlinkStyle, type RigSpec } from './Rig';

// Art: JStaff.dc.html (body, eye, beak), JReward/JStaff party (happy-eye arc), JEcho (hinged beak for talk/eat).
const spec: RigSpec = {
  id: 'ch-kiki', viewBox: '0 0 110 120', nativeW: 110, nativeH: 120,
  label: 'Kiki the parrot', happy: 'ch-a-chirp', celebrate: 'ch-a-dance',
};

const HAPPY_EYE = 'M62 46 C66 40 74 40 78 46';
// Board has no closed eye; the happy arc flipped downward reads as asleep.
const SLEEP_EYE = 'M62 46 C66 52 74 52 78 46';

export function Kiki(props: CharacterProps) {
  const { state = 'idle', lookX = 0, lookY = 0 } = props;
  const blink = useBlinkStyle();
  const smiling = state === 'happy' || state === 'celebrate';
  const mouthing = state === 'talk' || state === 'eat';
  return (
    <Rig spec={spec} props={props}>
      <path d="M20 112 C30 70 30 40 55 30 C82 22 98 46 92 76 C88 98 70 112 20 112 Z" fill="#FF6B6B" />
      <path className="ch-wing amb" d="M40 112 C48 86 62 76 78 80 C72 98 62 108 40 112 Z" fill="#4D96FF" />
      <path d="M30 112 C26 96 34 88 44 92 C42 102 38 108 30 112 Z" fill="#FFC940" />
      {smiling ? (
        <path d={HAPPY_EYE} stroke="#1F3B2A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      ) : state === 'sleep' ? (
        <path d={SLEEP_EYE} stroke="#1F3B2A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="70" cy="48" r="11" fill="#FFFDF6" />
          <g className="ch-look" style={lookTransform(lookX, lookY, 4, 3)}>
            <circle className="ch-blink amb" cx="72" cy="48" r="5" fill="#1F3B2A" style={blink} />
          </g>
        </>
      )}
      {mouthing ? (
        <>
          <path d="M86 52 C100 46 108 56 100 64 L86 60 Z" fill="#FF8A3D" />
          <path className="ch-jaw amb" d="M86 62 L100 66 C98 74 90 74 86 66 Z" fill="#C25A16" />
        </>
      ) : (
        <path d="M86 52 C100 50 106 62 98 72 C94 64 90 60 84 60 Z" fill="#FF8A3D" />
      )}
      <path d="M46 30 C44 16 52 8 60 6 C58 16 58 22 56 30 Z" fill="#3DDC84" />
    </Rig>
  );
}
