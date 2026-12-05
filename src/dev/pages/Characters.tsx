import { useState } from 'react';
import {
  ANIMAL_IDS, ANIMALS, AnimalAvatar, Ants, Butterfly, Character, Dragonfly, Firefly, KikiFlying, LilyPad,
  type AnimalId, type CharacterState,
} from '../../characters';

const STATES: CharacterState[] = ['idle', 'look', 'talk', 'happy', 'hmm', 'eat', 'celebrate', 'sleep'];
// Native board sizes so shots can be compared 1:1 with the boards.
const SIZE: Record<AnimalId, number> = { parrot: 110, frog: 44, lion: 120, monkey: 56, elephant: 132 };

export default function Characters() {
  const params = new URLSearchParams(location.search);
  const [lookX, setLookX] = useState(Number(params.get('lookX') ?? 0));
  const [lookY, setLookY] = useState(0);
  const [pulse, setPulse] = useState(0);
  const only = params.get('animal');
  const scale = Number(params.get('scale') ?? 1);
  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'auto', zIndex: 10, background: '#F4EEDC', padding: 16, fontFamily: "'Nunito', 'Rubik', system-ui, sans-serif", color: '#1F3B2A' }}>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
        <label>lookX <input type="range" min={-1} max={1} step={0.1} value={lookX} onChange={(e) => setLookX(+e.target.value)} /></label>
        <label>lookY <input type="range" min={-1} max={1} step={0.1} value={lookY} onChange={(e) => setLookY(+e.target.value)} /></label>
        <button onClick={() => setPulse(Date.now())} style={{ minHeight: 48, padding: '0 16px' }}>Replay one-shots</button>
      </div>
      <table style={{ borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th />
            {STATES.map((s) => <th key={s} style={{ padding: 4, fontSize: 13 }}>{s}</th>)}
          </tr>
        </thead>
        <tbody>
          {ANIMAL_IDS.filter((a) => !only || a === only).map((a) => (
            <tr key={a}>
              <th style={{ textAlign: 'left', fontSize: 13, paddingRight: 8 }}>{ANIMALS[a].name}</th>
              {STATES.map((s) => (
                <td key={s} style={{ padding: '24px 8px 8px', verticalAlign: 'bottom', textAlign: 'center' }}>
                  <Character animal={a} state={s} lookX={lookX} lookY={lookY} pulse={pulse} size={SIZE[a] * scale} onClick={() => setPulse(Date.now())} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', margin: '16px 0' }}>
        {ANIMAL_IDS.map((a) => <AnimalAvatar key={a} animal={a} size={40} onClick={() => {}} />)}
        {ANIMAL_IDS.map((a) => <AnimalAvatar key={a} animal={a} size={60} inset />)}
      </div>
      <div style={{ position: 'relative', height: 200, background: '#6EC6E8', borderRadius: 26, overflow: 'hidden', maxWidth: 400 }}>
        <Butterfly style={{ left: 40, top: 30 }} />
        <Butterfly color="#9B5DE5" wing={9} flap={0.28} path="map2" style={{ left: 300, top: 120 }} />
        <Firefly style={{ left: 200, top: 60 }} />
        <Firefly duration={3.4} style={{ left: 120, top: 150 }} />
        <Dragonfly style={{ left: 0, top: 50 }} />
        <LilyPad style={{ left: 300, top: 60 }} />
        <LilyPad big={false} duration={3.6} delay={-1} style={{ left: 26, top: 70 }} />
        <KikiFlying style={{ left: 0, top: 100 }} />
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 10, height: 14, overflow: 'hidden' }}><Ants /></div>
      </div>
    </div>
  );
}
