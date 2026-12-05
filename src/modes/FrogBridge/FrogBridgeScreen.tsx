import { useEffect, useMemo, useRef, useState } from 'react';
import { useSayOnMount } from '../../audio/useSay';
import { t } from '../../i18n';
import type { ModeScreenProps } from '../types';
import {
  Card,
  CtaButton,
  IconButton,
  Keyboard,
  ScreenHeader,
  Stage,
  StarIcon,
  Staff,
  STAFF_PRESETS,
  staffNoteX,
  staffY,
  type StaffNote,
} from '../../ui';
import { Dragonfly, Frog, LilyPad } from '../../characters';
import { useFx } from '../../fx';
import { audio } from '../../audio';
import { getLevel, keyLabels } from '../../core/levels';
import { songById } from '../../core/songs';
import { shouldHint } from '../../core/scoring';
import { NOTES, noteOf, type Pitch } from '../../core/notes';
import { useGameStore } from '../../state/store';
import { useNav } from '../../state/nav';
import { centerOf, FitBox, svgPointToClient, useShortScreen } from './fit';
import { confettiPieces, frogPosition, stonePositions } from './bridge';
import './frogBridge.css';

const STAFF_W = 338;
const STAFF_H = 140;
const RIVER_W = 358;
const RIVER_H = 210;
const STONE_IDLE = '#BFAF86';
const NOTE_COLORS = Object.values(NOTES).map((n) => n.color);
const SONG_GAP_MS = 420;

export function FrogBridgeScreen({ level }: ModeScreenProps) {
  useSayOnMount('say.hopAcross');
  const def = getLevel('frogBridge', level);
  const song = songById(def.song ?? 'mary').pitches;
  const notation = useGameStore((s) => s.settings.notation);
  const actions = useGameStore((s) => s.actions);
  const go = useNav((s) => s.go);
  const fx = useFx();
  const short = useShortScreen();

  const [step, setStep] = useState(0);
  const [hopKey, setHopKey] = useState(0);
  const [wobbleKey, setWobbleKey] = useState(0);
  const [lit, setLit] = useState<Pitch | null>(null);
  const [missesHere, setMissesHere] = useState(0);
  const [victory, setVictory] = useState(false);
  const totalMisses = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const cancelSong = useRef<(() => void) | null>(null);
  const staffBox = useRef<HTMLDivElement>(null);
  const stoneEls = useRef<(HTMLDivElement | null)[]>([]);

  const done = step >= song.length;
  const stones = useMemo(() => stonePositions(song.length), [song.length]);
  const [frogX, frogY] = frogPosition(step, stones);
  const expected = done ? null : song[step]!;
  const hint = expected && shouldHint(missesHere) ? expected : null;
  const confetti = useMemo(() => confettiPieces(NOTE_COLORS), []);

  const later = (ms: number, f: () => void) => {
    timers.current.push(setTimeout(f, ms));
  };
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      cancelSong.current?.();
    },
    [],
  );

  useEffect(() => {
    if (hint) fx.emit('hint');
  }, [hint, fx]);

  const noteX = (i: number) => staffNoteX('sequence', i, song.length, STAFF_PRESETS.bridge, STAFF_W);

  const onKey = (p: Pitch) => {
    if (done) {
      fx.emit('keyTap', { pitch: p });
      return;
    }
    if (p === expected) {
      const svg = staffBox.current?.querySelector('svg') ?? null;
      fx.emit('correct', {
        pitch: p,
        color: noteOf(p).color,
        at: svgPointToClient(svg, noteX(step), staffY('treble', p, 'bridge'), STAFF_W),
      });
      fx.emit('hop', { at: centerOf(stoneEls.current[step]) });
      setStep(step + 1);
      setHopKey((k) => k + 1);
      setMissesHere(0);
      setLit(p);
      later(500, () => setLit(null));
      if (step + 1 >= song.length) {
        later(600, () => setVictory(true));
        later(700, () => audio.playSequence(['G4', 'C5', 'E5', 'G5'], 110));
      }
    } else {
      fx.emit('wrong', { pitch: p });
      totalMisses.current += 1;
      setMissesHere((m) => m + 1);
      setWobbleKey((k) => k + 1);
    }
  };

  const listen = () => {
    cancelSong.current?.();
    cancelSong.current = audio.playSequence(song, SONG_GAP_MS, (i) => setLit(song[i]!));
    later(song.length * SONG_GAP_MS, () => setLit(null));
  };

  const again = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    fx.emit('newPrompt');
    setStep(0);
    setLit(null);
    setVictory(false);
    setMissesHere(0);
  };

  const finish = () => {
    const result = actions.recordSession({
      mode: 'frogBridge',
      level: def.index,
      misses: totalMisses.current,
    });
    go({ name: 'reward', result });
  };

  const notes: StaffNote[] = song.map((p, i) => ({
    pitch: p,
    fill: i < step ? noteOf(p).color : undefined,
    highlight: i === step,
    animation: i === step - 1 && hopKey > 0 ? 'fb-pop .3s cubic-bezier(.3,1.6,.5,1) both' : undefined,
  }));

  const labels = keyLabels(def.labels, notation);
  const frogState = victory ? 'celebrate' : hopKey > 0 ? 'happy' : 'idle';

  return (
    <Stage padding={short ? '20px 16px 16px' : undefined} gap={short ? 10 : 12}>
      <ScreenHeader
        say="say.hopAcross"
        title={t('mode.frogBridge')}
        subtitle={t('frog.sub')}
        onBack={() => go({ name: 'map' })}
        right={<IconButton icon="speaker" ariaLabel={t('frog.hear')} onClick={listen} />}
      />

      <Card>
        <div ref={staffBox}>
          <Staff
            clef="treble"
            width={STAFF_W}
            height={STAFF_H}
            layout="sequence"
            geometry="bridge"
            notes={notes}
            ariaLabel={`${song.length} note melody on the treble staff`}
          />
        </div>
      </Card>

      <FitBox w={RIVER_W} h={RIVER_H}>
        <div
          data-testid="river"
          style={{
            position: 'relative',
            width: RIVER_W,
            height: RIVER_H,
            borderRadius: 26,
            overflow: 'hidden',
            background: '#6EC6E8',
          }}
        >
          <svg aria-hidden="true" width={RIVER_W} height={RIVER_H} viewBox="0 0 358 210" style={{ position: 'absolute', inset: 0 }}>
            <path d="M0 0 H358 V36 C300 50 240 28 180 40 C120 52 60 30 0 44 Z" fill="#8CC77A" />
            <path d="M0 210 V168 C60 156 120 176 180 166 C240 156 300 174 358 162 V210 Z" fill="#8CC77A" />
            <path
              className="amb"
              d="M10 96 C60 88 90 104 130 96 C170 88 190 104 230 96"
              stroke="#A8E0F2"
              strokeWidth={4}
              fill="none"
              strokeLinecap="round"
              strokeDasharray="24 16"
              style={{ animation: 'fb-dash 2.4s linear infinite' }}
            />
            <path
              className="amb"
              d="M150 136 C190 128 220 144 260 136 C300 128 320 144 350 136"
              stroke="#A8E0F2"
              strokeWidth={4}
              fill="none"
              strokeLinecap="round"
              strokeDasharray="20 20"
              style={{ animation: 'fb-dash 3s linear -1s infinite' }}
            />
          </svg>
          <LilyPad big duration={3} style={{ left: 300, top: 50 }} />
          <LilyPad big={false} duration={3.6} delay={-1} style={{ left: 26, top: 62 }} />
          <Dragonfly style={{ left: 0, top: 50 }} />

          {stones.map(([x, y], i) => {
            const landed = i < step;
            const sinking = i === step - 1 && hopKey > 0;
            return (
              <div
                key={i}
                ref={(el) => {
                  stoneEls.current[i] = el;
                }}
                data-testid="stone"
                data-landed={landed || undefined}
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  width: 56,
                  height: 34,
                }}
              >
                <div
                  key={sinking ? `s${hopKey}` : 'rest'}
                  style={{
                    width: 56,
                    height: 34,
                    borderRadius: '50%',
                    background: landed ? noteOf(song[i]!).color : STONE_IDLE,
                    boxShadow: '0 5px 0 rgba(31,59,42,.25)',
                    transition: 'background .25s ease .45s',
                    animation: sinking ? 'fb-sink .4s ease .45s both' : undefined,
                  }}
                />
              </div>
            );
          })}

          <div
            data-testid="frog"
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 44,
              height: 36,
              transform: `translate(${frogX}px, ${frogY}px)`,
              transition: 'transform .5s linear',
            }}
          >
            <div
              key={wobbleKey}
              style={{
                width: 44,
                height: 36,
                transformOrigin: '50% 100%',
                animation: wobbleKey > 0 && !done ? 'fb-wobble .45s ease both' : undefined,
              }}
            >
              <Frog size={44} state={frogState} pulse={hopKey} />
            </div>
          </div>

          {done &&
            confetti.map((b, i) => (
              <div
                key={i}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: b.left,
                  top: 0,
                  width: 7,
                  height: 11,
                  background: b.color,
                  borderRadius: 2,
                  transform: 'translateY(-30px)',
                  animation: b.animation,
                }}
              />
            ))}
        </div>
      </FitBox>

      {done && (
        <>
          <CtaButton
            size="sm"
            onClick={again}
            fontSize={short ? 18 : undefined}
            style={{
              flexShrink: 0,
              animation: 'fb-pop .45s cubic-bezier(.3,1.6,.5,1) .3s both',
            }}
          >
            {t('frog.again')}
          </CtaButton>
          <CtaButton
            size="sm"
            variant="green"
            onClick={finish}
            ariaLabel={t('frog.finish')}
            style={{
              flexShrink: 0,
              animation: 'fb-pop .45s cubic-bezier(.3,1.6,.5,1) .9s both',
            }}
          >
            <StarIcon size={28} />
            {t('frog.done')}
          </CtaButton>
        </>
      )}

      <div style={{ flex: 1 }} />
      {/* Short phones: once across, the two buttons take the keybed's place. */}
      {!(done && short) && (
        <Keyboard
          keys={def.keys}
          {...labels}
          lit={lit ? [lit] : []}
          hint={hint}
          height={190}
          onKey={onKey}
          style={done ? { minHeight: 110 } : undefined}
        />
      )}
    </Stage>
  );
}
