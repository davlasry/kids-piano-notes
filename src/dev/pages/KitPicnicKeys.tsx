import { useState } from 'react';
import { noteOf, whiteKeys, type Pitch } from '../../core/notes';
import { Card, IconButton, Keyboard, ScreenHeader, Stage, Staff, uiAnim } from '../../ui';

const CHORD: Pitch[] = ['C4', 'E4', 'G4'];

// Dev replica of design/project/JPicnic.dc.html (initial state); blanket + seats are inline stand-ins.
export default function KitPicnicKeys() {
  const [hit, setHit] = useState<Pitch[]>([]);
  const [wobble, setWobble] = useState<{ p: Pitch | null; k: number }>({ p: null, k: 0 });

  return (
    <Stage>
      <ScreenHeader
        title="Chord picnic"
        subtitle="3 friends share one blanket"
        onBack={() => {}}
        right={<IconButton icon="speaker" tone="green" label="Do" ariaLabel="Hear the Do chord" />}
      />

      <div style={{ display: 'flex', gap: 10 }}>
        <Card flat radius={22} padding="4px 6px">
          <Staff
            clef="treble"
            width={130}
            height={140}
            layout="chord"
            notes={CHORD.map((p) => ({
              pitch: p,
              fill: hit.includes(p) ? noteOf(p).color : undefined,
              animation: hit.includes(p) ? uiAnim.pop : undefined,
            }))}
            ariaLabel="Do chord stacked on the treble staff"
          />
        </Card>
        <Card
          flat
          radius={22}
          padding={12}
          style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4 }}
        >
          <div style={{ fontSize: 16, fontWeight: 800, color: '#3E7A4F' }}>A chord is a</div>
          <div style={{ fontSize: 22, fontWeight: 900, lineHeight: 1.1 }}>snowman of notes</div>
          <div style={{ fontSize: 15, fontWeight: 700 }}>Skip one key, take one, skip one, take one.</div>
        </Card>
      </div>

      <div style={{ position: 'relative', height: 230 }}>
        <div
          style={{
            position: 'absolute', left: 20, right: 20, top: 70, height: 140, borderRadius: 26,
            transform: 'perspective(500px) rotateX(35deg)', backgroundColor: '#FF8A3D',
            backgroundImage:
              'repeating-linear-gradient(90deg, rgba(255,253,246,.55) 0 22px, transparent 22px 44px), repeating-linear-gradient(0deg, rgba(255,253,246,.55) 0 22px, transparent 22px 44px)',
            boxShadow: '0 10px 0 rgba(31,59,42,.15)',
          }}
        />
        <div style={{ position: 'absolute', left: 0, right: 0, top: 40, display: 'flex', justifyContent: 'space-around' }}>
          {CHORD.map((p) => (
            <div key={p} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div style={{ position: 'relative', width: 84, height: 84 }}>
                <div
                  className="amb"
                  style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '3px dashed #FFFDF6', animation: uiAnim.dashpulse }}
                />
              </div>
              <div style={{ background: '#FFFDF6', borderRadius: 999, padding: '2px 12px', fontSize: 16, fontWeight: 900 }}>
                {noteOf(p).solfege}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ flex: 1 }} />
      <Keyboard
        keys={whiteKeys('C4', 'D5')}
        notation="solfege"
        height={200}
        lit={hit}
        glow={CHORD.filter((p) => !hit.includes(p))}
        wobble={wobble.p}
        wobbleKey={wobble.k}
        onKey={(p) => {
          if (CHORD.includes(p)) setHit((h) => (h.includes(p) ? h : [...h, p]));
          else setWobble((w) => ({ p, k: w.k + 1 }));
        }}
      />
    </Stage>
  );
}
