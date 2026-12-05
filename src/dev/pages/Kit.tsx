import { useState, type ReactNode } from 'react';
import { noteOf, whiteKeys, type Notation, type Pitch } from '../../core/notes';
import {
  Card,
  Chip,
  CtaButton,
  IconButton,
  JungleTop,
  Keyboard,
  NoteTag,
  PillButton,
  PillToggle,
  ProgressDots,
  ScreenHeader,
  SpeechBubble,
  StarIcon,
  Staff,
  staffY,
  uiAnim,
} from '../../ui';

const WIDTHS = [360, 390, 430] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 style={{ margin: '16px 0 0', fontSize: 18, fontWeight: 900, color: '#2F6B45' }}>{title}</h2>
      {children}
    </section>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <div style={{ fontSize: 13, fontWeight: 800, color: '#3E7A4F' }}>{children}</div>;
}

/** Phone-width frame with the Stage's side gutters. */
function Frame({ width, children }: { width: number; children: ReactNode }) {
  return (
    <div style={{ width, padding: '0 16px', boxSizing: 'border-box', flexShrink: 0 }}>
      <Label>{width}px</Label>
      {children}
    </div>
  );
}

export default function Kit() {
  const [last, setLast] = useState<string>('—');
  const [names, setNames] = useState<'sol' | 'abc'>('sol');
  const [clef, setClef] = useState<'treble' | 'bass'>('treble');
  const [filled, setFilled] = useState(2);
  const [bump, setBump] = useState(0);
  const [wob, setWob] = useState<{ p: Pitch | null; k: number }>({ p: null, k: 0 });
  const [pop, setPop] = useState(0);
  const onKey = (p: Pitch, at: { x: number; y: number }) => setLast(`${p} @ ${Math.round(at.x)},${Math.round(at.y)}`);
  const treble = whiteKeys('C4', 'B4');

  const notations: { n: Notation; sub?: Notation; dots?: boolean; h: number; label: string }[] = [
    { n: 'solfege', sub: 'letters', h: 220, label: 'JStaff "Both": solfège + letters sub row, 220' },
    { n: 'solfege', h: 190, label: 'JBridge: solfège, 190' },
    { n: 'letters', h: 200, label: 'letters, 200' },
    { n: 'hidden', h: 200, label: 'JRain: hidden (12px dot only), 200' },
    { n: 'hidden', dots: false, h: 200, label: 'hidden + showDots=false' },
  ];

  return (
    <div style={{ height: '100%', overflowY: 'auto', background: '#F4EEDC', fontFamily: "'Nunito', 'Rubik', system-ui, sans-serif", color: '#1F3B2A' }}>
      <div style={{ position: 'sticky', top: 0, zIndex: 5, background: '#2F6B45', color: '#FFFDF6', padding: '8px 16px', fontWeight: 900 }}>
        UI kit · last key: {last}
      </div>
      <div style={{ padding: '0 0 80px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ padding: '0 16px' }}>
          <Section title="Keyboard · notations">
            {notations.map((v) => (
              <div key={v.label} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <Label>{v.label}</Label>
                <Keyboard keys={treble} notation={v.n} subNotation={v.sub} showDots={v.dots} height={v.h} onKey={onKey} />
              </div>
            ))}
          </Section>

          <Section title="Keyboard · states">
            <Label>lit Mi+Sol · hint La · tap any key to wobble it</Label>
            <Keyboard
              keys={treble}
              notation="solfege"
              lit={['E4', 'G4']}
              hint="A4"
              wobble={wob.p}
              wobbleKey={wob.k}
              onKey={(p, at) => {
                onKey(p, at);
                setWob((w) => ({ p, k: w.k + 1 }));
              }}
            />
            <Label>disabled</Label>
            <Keyboard keys={treble} notation="solfege" disabled height={190} onKey={onKey} />
            <Label>bass C3–B3</Label>
            <Keyboard keys={whiteKeys('C3', 'B3')} notation="letters" height={190} onKey={onKey} />
            <Label>JPicnic: 9 keys C4–D5, 200, glow on Do-chord seats, Mi lit</Label>
            <Keyboard keys={whiteKeys('C4', 'D5')} notation="solfege" height={200} lit={['E4']} glow={['C4', 'G4']} onKey={onKey} />
          </Section>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <div style={{ display: 'flex', gap: 0, alignItems: 'flex-start' }}>
            {WIDTHS.map((w) => (
              <Frame key={w} width={w}>
                <Keyboard keys={treble} notation="both" height={220} onKey={onKey} />
                <div style={{ height: 16 }} />
                <Keyboard keys={whiteKeys('C4', 'D5')} notation="letters" height={200} onKey={onKey} />
              </Frame>
            ))}
          </div>
        </div>

        <div style={{ padding: '0 16px' }}>
          <Section title="Staff">
            <Label>single · kiki · each treble note (C4 gets a ledger) — tag placed with staffY</Label>
            <Card>
              <div style={{ position: 'relative' }}>
                <Staff
                  clef="treble"
                  width={338}
                  height={150}
                  layout="sequence"
                  geometry={{ ...STAFF_KIKI_SEQ }}
                  notes={treble.map((p) => ({ pitch: p, fill: noteOf(p).color }))}
                  ariaLabel="Treble notes C4 to B4"
                />
              </div>
            </Card>
            <Card>
              <div style={{ position: 'relative' }}>
                <Staff
                  clef={clef}
                  width={338}
                  height={150}
                  layout="single"
                  notes={[{ pitch: clef === 'treble' ? 'C4' : 'B3', fill: '#FF5A5F', animation: uiAnim.drop }]}
                  ariaLabel="One note"
                  key={clef}
                />
                <NoteTag
                  pitch={clef === 'treble' ? 'C4' : 'B3'}
                  style={{ position: 'absolute', left: 222, top: staffY(clef, clef === 'treble' ? 'C4' : 'B3', 'kiki') - 30 }}
                >
                  {clef === 'treble' ? 'Do!' : 'Si!'}
                </NoteTag>
              </div>
            </Card>
            <Label>single · bass, every note C3–B3</Label>
            <Card>
              <Staff
                clef="bass"
                width={338}
                height={150}
                layout="sequence"
                geometry={{ ...STAFF_KIKI_SEQ, bassClef: { x: 14, size: 70 } }}
                notes={whiteKeys('C3', 'B3').map((p) => ({ pitch: p }))}
                ariaLabel="Bass notes C3 to B3"
              />
            </Card>
            <Label>sequence · bridge (glow box on current note)</Label>
            <Card>
              <Staff
                clef="treble"
                width={338}
                height={140}
                layout="sequence"
                notes={(['E4', 'D4', 'C4', 'D4', 'E4'] as Pitch[]).map((p, i) => ({
                  pitch: p,
                  fill: i < 2 ? noteOf(p).color : undefined,
                  highlight: i === 2,
                }))}
                ariaLabel="Five note melody on the treble staff"
              />
            </Card>
            <Label>chord · picnic (Do, Fa, Sol chords)</Label>
            <div style={{ display: 'flex', gap: 10 }}>
              {([['C4', 'E4', 'G4'], ['F4', 'A4', 'C5'], ['G4', 'B4', 'D5']] as Pitch[][]).map((c) => (
                <Card key={c.join()} flat radius={22} padding="4px 6px">
                  <Staff clef="treble" width={100} height={140} layout="chord" geometry={{ ...PICNIC_NARROW }} notes={c.map((p) => ({ pitch: p }))} ariaLabel="chord" />
                </Card>
              ))}
            </div>
            <Label>band (JClefs) · treble Sol line / bass Fa line</Label>
            <Card padding="14px 16px" rotate={-1}>
              <Staff clef="treble" width={326} height={120} layout="single" geometry="clefs" bandPitch="G4" bandColor="#2EC4B6" notes={[{ pitch: 'G4', fill: '#2EC4B6' }]} ariaLabel="Treble clef with Sol line" />
            </Card>
            <Card padding="14px 16px" rotate={1}>
              <Staff clef="bass" width={326} height={120} layout="single" geometry="clefs" bandPitch="F3" bandColor="#3DDC84" notes={[{ pitch: 'F3', fill: '#3DDC84' }]} ariaLabel="Bass clef with Fa line" />
            </Card>
            <Label>rain geometry (stemless, 358×250)</Label>
            <Card padding={0} style={{ overflow: 'hidden' }}>
              <Staff clef="treble" width={358} height={250} layout="sequence" geometry="rain" notes={(['F4', 'G4', 'C4', 'E5'] as Pitch[]).map((p) => ({ pitch: p }))} ariaLabel="Fruit parade staff" />
            </Card>
          </Section>

          <Section title="Paper primitives">
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <IconButton icon="back" ariaLabel="Back" />
              <IconButton icon="speaker" ariaLabel="Hear" />
              <IconButton icon="speakerLoud" ariaLabel="Hear loud" />
              <IconButton icon="speaker" tone="green" label="Do" ariaLabel="Hear the Do chord" />
              <StarIcon size={30} />
              <StarIcon size={54} />
              <Chip>High notes · birds</Chip>
              <Chip background="#E2D6B4">Low notes · elephants</Chip>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <PillToggle
                ariaLabel="Clef"
                value={clef}
                onChange={setClef}
                options={[
                  { value: 'treble', label: 'Sol clef' },
                  { value: 'bass', label: 'Fa clef' },
                ]}
              />
              <PillToggle
                ariaLabel="Note names"
                compact
                value={names}
                onChange={setNames}
                options={[
                  { value: 'sol', label: 'Do Re Mi' },
                  { value: 'abc', label: 'C D E' },
                ]}
              />
              <button
                type="button"
                onClick={() => {
                  setFilled((f) => (f >= 5 ? 0 : f + 1));
                  setBump((b) => b + 1);
                }}
                style={{ border: 0, background: 'none', padding: 8 }}
              >
                <ProgressDots total={5} filled={filled} bumpKey={bump} />
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }} onClick={() => setPop((p) => p + 1)}>
              <SpeechBubble popKey={pop}>Squawk! Which note is this? (tap to pop)</SpeechBubble>
            </div>
            <SpeechBubble animation={uiAnim.wobble}>Hmm… count the lines! (wobble)</SpeechBubble>
            <div style={{ display: 'flex', gap: 8 }}>
              {treble.map((p) => (
                <NoteTag key={p} pitch={p} animation="none">
                  {noteOf(p).solfege}!
                </NoteTag>
              ))}
            </div>
            <ScreenHeader title="Frog bridge" subtitle="Play the notes to hop across" onBack={() => {}} right={<IconButton icon="speaker" ariaLabel="Hear the song" />} />
            <ScreenHeader title="Meet the clefs" onBack={() => {}} />
            <Card padding="14px 16px" rotate={-1}>
              Card, rotate −1°
            </Card>
            <CtaButton size="sm">You crossed! Play the song again</CtaButton>
            <CtaButton size="sm" variant="green">Picnic time! Next chord</CtaButton>
            <CtaButton size="md">Open my sticker</CtaButton>
            <CtaButton size="lg">Try it with Kiki</CtaButton>
            <CtaButton size="lg" icon="book" fontSize={22}>My sticker book</CtaButton>
            <div style={{ padding: '0 4px' }}>
              <CtaButton size="xl" icon="play" breathing>
                Play level 6
              </CtaButton>
            </div>
            <CtaButton size="hero" icon="play" breathing>
              Play
            </CtaButton>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <PillButton icon="speaker">Hear it again</PillButton>
              <PillButton size="sm" background="#CFE8B8">Feed Kiki again</PillButton>
              <PillButton size="lg">Back to the jungle</PillButton>
            </div>
          </Section>

          <Section title="JungleTop variants">
            {(['staff', 'echo', 'map'] as const).map((v) => (
              <div key={v} style={{ position: 'relative', height: v === 'map' ? 420 : 240, borderRadius: 16, overflow: 'hidden', background: '#F4EEDC', outline: '1px dashed #BFAF86' }}>
                <JungleTop variant={v} />
                <div style={{ position: 'absolute', left: 12, bottom: 8 }}>
                  <Label>{v}</Label>
                </div>
              </div>
            ))}
          </Section>
        </div>
      </div>
    </div>
  );
}

const STAFF_KIKI_SEQ = {
  topLine: 40, lineInset: 6, trebleClef: { x: 10, size: 86 }, bassClef: { x: 14, size: 70 },
  rx: 13, ry: 9.5, stem: { dx: 12, len: 48 }, ledgerHalf: 20, noteX: 196, seqX0: 96, seqDx: 36,
};
const PICNIC_NARROW = {
  topLine: 36, lineInset: 4, trebleClef: { x: 6, size: 80 }, bassClef: { x: 8, size: 66 },
  rx: 11, ry: 8.5, stem: { dx: 11, len: 40 }, ledgerHalf: 16, noteX: 74, seqX0: 70, seqDx: 30,
};
