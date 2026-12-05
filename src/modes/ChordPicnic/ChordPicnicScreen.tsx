import { useCallback, useEffect, useRef, useState } from 'react';
import { useSayOnMount } from '../../audio/useSay';
import { t } from '../../i18n';
import { audio } from '../../audio';
import { chordColor, chordName, type ChordQuality } from '../../core/chords';
import { getLevel, keyLabels } from '../../core/levels';
import { noteOf, type Pitch } from '../../core/notes';
import { makeRounds } from '../../core/rounds';
import type { ChordId } from '../../core/types';
import { useFx } from '../../fx';
import { useGameStore } from '../../state/store';
import { useNav } from '../../state/nav';
import { Card, CtaButton, IconButton, Keyboard, ProgressDots, ScreenHeader, Stage, Staff, uiAnim } from '../../ui';
import type { ModeScreenProps } from '../types';
import { PickCards, QualityCards, type Wobble } from './AnswerCards';
import { PicnicScene } from './PicnicScene';
import { chordOf, freshRound, glowKeys, pickAnswer, tapKey, type RoundState } from './picnicLogic';

const PARTY_DELAY_MS = 600;
const CTA_ANIM = 'ui-pop .45s cubic-bezier(.3,1.6,.5,1) .6s both';

const COPY_PREFIX = { chord: 'chord', pickChord: 'pick', quality: 'quality' } as const;
const copyFor = (kind: keyof typeof COPY_PREFIX) => {
  const p = COPY_PREFIX[kind];
  return { sub: t(`${p}.sub`), a: t(`${p}.a`), b: t(`${p}.b`), c: t(`${p}.c`) };
};

function useShortScreen(): boolean {
  const read = () => (typeof window === 'undefined' ? false : window.innerHeight < 760);
  const [short, setShort] = useState(read);
  useEffect(() => {
    const on = () => setShort(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return short;
}

function centerOf(el: HTMLElement | null): { x: number; y: number } | undefined {
  if (!el) return undefined;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export function ChordPicnicScreen({ level }: ModeScreenProps) {
  useSayOnMount('say.picnicTime');
  const lvl = getLevel('chordPicnic', level);
  const [rounds] = useState(() => makeRounds(lvl, Date.now()));
  const [idx, setIdx] = useState(0);
  const [rs, setRs] = useState<RoundState>(freshRound);
  const [dropping, setDropping] = useState<Pitch[]>([]);
  const [party, setParty] = useState(false);
  const [keyWobble, setKeyWobble] = useState<{ p: Pitch | null; k: number }>({ p: null, k: 0 });
  const [chordWobble, setChordWobble] = useState<Wobble<ChordId>>({ id: null, k: 0 });
  const [qualityWobble, setQualityWobble] = useState<Wobble<ChordQuality>>({ id: null, k: 0 });
  const missesBefore = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const sceneRef = useRef<HTMLDivElement>(null);

  const notation = useGameStore((s) => s.settings.notation);
  const recordSession = useGameStore((s) => s.actions.recordSession);
  const go = useNav((s) => s.go);
  const fx = useFx();
  const short = useShortScreen();

  const round = rounds[idx]!;
  const chord = chordOf(round);
  const copy = copyFor(round.kind in COPY_PREFIX ? (round.kind as keyof typeof COPY_PREFIX) : 'chord');
  const build = round.kind === 'chord';

  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hear = useCallback(
    (duration = 1.8) => audio.playChord(round.expected, { strum: 0.05, duration }),
    [round],
  );

  useEffect(() => {
    if (build) return;
    const t = setTimeout(() => hear(), 600);
    return () => clearTimeout(t);
  }, [build, hear]);

  const celebrate = (delayMs: number) =>
    later(() => {
      hear(2.2);
      fx.emit('chordComplete', { at: centerOf(sceneRef.current), color: chordColor(chord) });
      setParty(true);
    }, delayMs);

  const onKey = (p: Pitch, at: { x: number; y: number }) => {
    const { state, outcome } = tapKey(round, rs, p);
    setRs(state);
    if (outcome === 'wrong') {
      fx.emit('wrong', { pitch: p });
      setKeyWobble((w) => ({ p, k: w.k + 1 }));
      return;
    }
    if (outcome === 'noop') {
      fx.emit('keyTap', { pitch: p });
      return;
    }
    fx.emit('correct', { pitch: p, color: noteOf(p).color, at });
    setDropping([p]);
    if (outcome === 'complete') celebrate(PARTY_DELAY_MS);
  };

  const onPick = (pick: ChordId | ChordQuality, at: { x: number; y: number }) => {
    const { state, correct } = pickAnswer(round, rs, pick);
    if (state === rs) return;
    setRs(state);
    if (!correct) {
      fx.emit('wrong');
      if (round.kind === 'quality') setQualityWobble((w) => ({ id: pick as ChordQuality, k: w.k + 1 }));
      else setChordWobble((w) => ({ id: pick as ChordId, k: w.k + 1 }));
      return;
    }
    fx.emit('correct', { color: chordColor(chord), at });
    setDropping([...round.expected]);
    // Three staggered drops (0.15s apart) land before the group jump.
    celebrate(PARTY_DELAY_MS + 300);
  };

  const next = () => {
    const misses = missesBefore.current + rs.misses;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (idx + 1 >= rounds.length) {
      const result = recordSession({ mode: 'chordPicnic', level: lvl.index, misses });
      go({ name: 'reward', result });
      return;
    }
    missesBefore.current = misses;
    fx.emit('newPrompt');
    setIdx(idx + 1);
    setRs(freshRound());
    setDropping([]);
    setParty(false);
  };

  const staffNotes = build || rs.complete
    ? round.expected.map((p) => {
        const on = rs.hit.includes(p);
        return {
          pitch: p,
          fill: on ? noteOf(p).color : undefined,
          animation: on && (party || rs.last === p || (!build && dropping.includes(p))) ? uiAnim.pop : undefined,
        };
      })
    : [];

  const name = chordName(chord, notation);
  const cta = (
    <CtaButton size="sm" variant="green" onClick={next} style={{ animation: CTA_ANIM, flexShrink: 0 }}>
      {t('chord.next')}
    </CtaButton>
  );

  return (
    <Stage padding={short ? '16px 16px 8px' : undefined} gap={short ? 8 : 12}>
      <ScreenHeader
        say="say.picnicTime"
        title={t('mode.chordPicnic')}
        subtitle={copy.sub}
        onBack={() => go({ name: 'map' })}
        right={
          <IconButton
            icon="speaker"
            tone="green"
            label={build ? name : undefined}
            ariaLabel={build ? t('chord.hear', { name }) : t('chord.hearAny')}
            onClick={() => hear()}
          />
        }
      />

      <div style={{ display: 'flex', gap: 10, flexShrink: 0 }}>
        <Card flat radius={22} padding="4px 6px">
          <Staff
            clef="treble"
            width={130}
            height={140}
            layout="chord"
            notes={staffNotes}
            ariaLabel={build || rs.complete ? t('chord.stacked', { name }) : t('chord.mystery')}
            style={short ? { width: 104 } : undefined}
          />
        </Card>
        <Card
          flat
          radius={22}
          padding={12}
          style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4 }}
        >
          <div style={{ fontSize: 16, fontWeight: 800, color: '#3E7A4F' }}>{copy.a}</div>
          <div style={{ fontSize: 22, fontWeight: 900, lineHeight: 1.1 }}>{copy.b}</div>
          {!short && <div style={{ fontSize: 15, fontWeight: 700 }}>{copy.c}</div>}
        </Card>
      </div>

      <PicnicScene
        ref={sceneRef}
        seats={round.expected}
        hit={rs.hit}
        dropping={dropping}
        party={party}
        notation={notation}
        compact={short}
        hideLabels={!build}
        overlay={<ProgressDots total={rounds.length} filled={idx + (rs.complete ? 1 : 0)} bumpKey={rs.complete ? idx + 1 : 0} fillDelay=".2s" />}
      />

      {build && rs.complete && cta}

      <div style={{ flex: 1 }} />

      {build && (
        <Keyboard
          keys={lvl.keys}
          {...keyLabels(lvl.labels, notation)}
          height={short ? 140 : 200}
          lit={rs.hit}
          glow={glowKeys(lvl.index, round, rs)}
          wobble={keyWobble.p}
          wobbleKey={keyWobble.k}
          onKey={onKey}
        />
      )}
      {round.kind === 'pickChord' &&
        (rs.complete ? cta : <PickCards choices={round.chordChoices ?? [chord]} notation={notation} wobble={chordWobble} onPick={onPick} />)}
      {round.kind === 'quality' && (rs.complete ? cta : <QualityCards wobble={qualityWobble} onPick={onPick} />)}
    </Stage>
  );
}
