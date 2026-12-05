import { useState } from 'react';
import { whiteKeys, type Pitch } from '../../core/notes';
import type { Clef } from '../../core/types';
import { Card, IconButton, JungleTop, Keyboard, PillToggle, ProgressDots, SpeechBubble, Stage, Staff, uiAnim } from '../../ui';

// Dev replica of design/project/JStaff.dc.html (initial state) built only from ui/ components.
export default function KitStaffReplica() {
  const [clef, setClef] = useState<Clef>('treble');
  const [lit, setLit] = useState<Pitch[]>([]);
  const keys = clef === 'treble' ? whiteKeys('C4', 'B4') : whiteKeys('C3', 'B3');
  const target: Pitch = clef === 'treble' ? 'G4' : 'G3';
  const params = new URLSearchParams(location.search);
  const hint = params.has('hint') ? target : null;

  return (
    <Stage>
      <JungleTop variant="staff" />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative' }}>
        <IconButton icon="back" ariaLabel="Back to map" />
        <PillToggle
          ariaLabel="Clef"
          value={clef}
          onChange={setClef}
          options={[
            { value: 'treble', label: 'Sol clef' },
            { value: 'bass', label: 'Fa clef' },
          ]}
        />
        <ProgressDots total={5} filled={2} />
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, position: 'relative', paddingTop: 8 }}>
        <KikiStandIn />
        <SpeechBubble popKey={clef} style={{ marginBottom: 30 }}>
          Squawk! Which note is this?
        </SpeechBubble>
      </div>

      <Card>
        <Staff
          key={clef}
          clef={clef}
          width={338}
          height={150}
          layout="single"
          notes={[{ pitch: target, animation: uiAnim.drop, fill: lit.includes(target) ? '#2EC4B6' : undefined }]}
          ariaLabel={`${clef === 'treble' ? 'Treble' : 'Bass'} clef staff with one note`}
        />
      </Card>

      <div style={{ flex: 1 }} />
      <div style={{ textAlign: 'center', fontSize: 14, fontWeight: 800, color: '#3E7A4F' }}>
        {clef === 'treble' ? 'Keys around middle Do' : 'Low keys, one octave down'}
      </div>
      <Keyboard
        keys={keys}
        notation="solfege"
        subNotation="hidden"
        height={220}
        lit={lit}
        hint={hint}
        onKey={(p) => setLit(p === target ? [p] : [])}
      />
    </Stage>
  );
}

/** Kiki from the board, inline (characters/ owns the real one). */
function KikiStandIn() {
  return (
    <div style={{ position: 'relative', width: 110, height: 120, flexShrink: 0 }}>
      <svg width="110" height="120" viewBox="0 0 110 120" role="img" aria-label="Kiki the parrot">
        <path d="M20 112 C30 70 30 40 55 30 C82 22 98 46 92 76 C88 98 70 112 20 112 Z" fill="#FF6B6B" />
        <path d="M40 112 C48 86 62 76 78 80 C72 98 62 108 40 112 Z" fill="#4D96FF" />
        <path d="M30 112 C26 96 34 88 44 92 C42 102 38 108 30 112 Z" fill="#FFC940" />
        <circle cx="70" cy="48" r="11" fill="#FFFDF6" />
        <circle cx="72" cy="48" r="5" fill="#1F3B2A" />
        <path d="M86 52 C100 50 106 62 98 72 C94 64 90 60 84 60 Z" fill="#FF8A3D" />
        <path d="M46 30 C44 16 52 8 60 6 C58 16 58 22 56 30 Z" fill="#3DDC84" />
      </svg>
    </div>
  );
}
