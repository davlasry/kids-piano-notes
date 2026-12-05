import { useEffect, useRef, useState } from 'react';
import { solfegeName, t } from '../../i18n';
import { audio } from '../../audio';
import { Kiki } from '../../characters';
import { keyLabels } from '../../core/levels';
import { noteOf, type Pitch } from '../../core/notes';
import type { Clef } from '../../core/types';
import { useFx } from '../../fx';
import { useNav } from '../../state/nav';
import { useGameStore } from '../../state/store';
import type { SessionResult } from '../../state/types';
import {
  Card,
  CtaButton,
  IconButton,
  JungleTop,
  Keyboard,
  NoteTag,
  PillButton,
  PillToggle,
  ProgressDots,
  SpeechBubble,
  Stage,
  Staff,
  StarIcon,
  STAFF_PRESETS,
  staffY,
  uiAnim,
} from '../../ui';
import { centerOf, svgPoint, useLater } from '../FindKey/useNoteSession';
import type { ModeScreenProps } from '../types';
import { bassUnlocked, levelForClef, useReadStaffRound } from './useReadStaffRound';
import './readStaff.css';

const STAFF_W = 338;
const STAFF_H = 150;
const G = STAFF_PRESETS.kiki;

export function ReadStaffScreen({ level }: ModeScreenProps) {
  return <ReadStaffGame key={level} level={level} />;
}

/** Board pupil: (72,48) at rest; after a tap 68/71/74 for left/middle/right keys, y 51. */
function look(pressed: number | null, count: number): { x: number; y: number } {
  if (pressed === null) return { x: 0, y: 0 };
  const mid = Math.floor(count / 2);
  return { x: pressed < mid ? -1 : pressed > mid ? 0.5 : -0.25, y: 1 };
}

function ReadStaffGame({ level }: ModeScreenProps) {
  const notation = useGameStore((s) => s.settings.notation);
  const progress = useGameStore((s) => s.progress);
  const actions = useGameStore((s) => s.actions);
  const go = useNav((s) => s.go);
  const fx = useFx();
  const later = useLater();
  const staffRef = useRef<HTMLDivElement>(null);
  const dotsRef = useRef<HTMLDivElement>(null);
  const kikiRef = useRef<HTMLDivElement>(null);
  const kikiActRef = useRef<HTMLDivElement>(null);
  const [pressed, setPressed] = useState<number | null>(null);
  const [result, setResult] = useState<SessionResult | null>(null);

  const s = useReadStaffRound(level, (misses) => {
    const r = actions.recordSession({ mode: 'readStaff', level: s.def.index, misses });
    setResult(r);
    fx.emit('sessionEnd');
  });
  const { target, last, def } = s;
  const clef: Clef = def.clef ?? 'treble';
  const n = noteOf(target);
  const noteY = staffY(clef, target, G);
  const labels = keyLabels(def.labels, notation);
  const showToggle = bassUnlocked(progress);

  useEffect(() => {
    if (result) audio.voice('say.kikiIsFull');
  }, [result]);

  useEffect(() => {
    if (s.promptKey === 0) audio.voice('say.feedKiki');
  }, [s.promptKey]);

  useEffect(() => {
    if (s.hint) fx.emit('hint', { pitch: s.hint });
  }, [s.hint, fx]);

  const onKey = (p: Pitch) => {
    setPressed(def.keys.indexOf(p));
    const r = s.tap(p);
    if (r === 'ignored') return fx.emit('keyTap', { pitch: p });
    if (r === 'wrong') return fx.emit('wrong', { pitch: p });
    const head = svgPoint(staffRef.current?.querySelector('svg'), STAFF_W, G.noteX, noteY);
    fx.emit('correct', { pitch: p, color: n.color, at: head });
    const step = s.fed + 1;
    later(() => {
      const dot = dotsRef.current?.querySelectorAll('[role="img"] > div')[step - 1];
      fx.emit('starEarned', { at: head, target: centerOf(dot), step });
    }, 100);
    later(() => {
      const k = kikiRef.current?.getBoundingClientRect();
      // Board floats ♪ ♫ from left 74/90, top 6/20 of Kiki's 110×120 box.
      fx.emit('characterTap', { animal: 'parrot', at: k ? { x: k.left + 94, y: k.top + 28 } : undefined });
    }, 200);
  };

  useEffect(() => {
    if (s.promptKey > 0 && !result) fx.emit('newPrompt');
  }, [s.promptKey]);

  const pickClef = (c: Clef) => {
    if (c === clef) return;
    const to = levelForClef(progress, def, c);
    if (to === null) return;
    actions.setSetting('lastClef', c);
    fx.emit('toggle');
    go({ name: 'play', mode: 'readStaff', level: to });
  };

  const again = () => {
    setResult(null);
    setPressed(null);
    s.restart();
  };

  const bubble =
    last === null
      ? t('read.which')
      : last === 'correct'
        ? t('read.yum')
        : s.missesThisRound >= 2
          ? t('read.glow')
          : t('read.count');
  const kikiAnim = last === 'correct' ? 'rs-chirp .5s ease both' : last === 'wrong' ? 'rs-tilt .5s ease both' : 'none';
  // Replays chirp/tilt per judged tap without remounting Kiki (pupils keep their .2s glide).
  useEffect(() => {
    const el = kikiActRef.current;
    if (!el) return;
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = kikiAnim;
  }, [s.tick, kikiAnim]);
  const eyes = look(pressed, def.keys.length);
  const tagName = notation === 'letters' ? n.letter : solfegeName(n.id);

  return (
    <Stage>
      <JungleTop variant="staff" />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative' }}>
        <IconButton icon="back" ariaLabel={t('back.map')} onClick={() => go({ name: 'map' })} />
        {showToggle && (
          <PillToggle
            ariaLabel={t('read.clef')}
            value={clef}
            onChange={pickClef}
            options={[
              { value: 'treble', label: t('clefs.sol') },
              { value: 'bass', label: t('clefs.fa') },
            ]}
          />
        )}
        <div ref={dotsRef}>
          <ProgressDots
            total={s.total}
            filled={s.fed}
            bumpKey={last === 'correct' ? s.tick : 0}
            ariaLabel={`${s.fed} of ${s.total} fed`}
          />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, position: 'relative', paddingTop: 8 }}>
        <div ref={kikiRef} style={{ position: 'relative', width: 110, height: 120, flexShrink: 0 }}>
          <div ref={kikiActRef} style={{ width: 110, height: 120, transformOrigin: '50% 100%' }}>
            <Kiki size={110} lookX={eyes.x} lookY={eyes.y} />
          </div>
        </div>
        <SpeechBubble popKey={`${s.promptKey}-${s.tick}`} style={{ marginBottom: 30 }}>
          {bubble}
        </SpeechBubble>
      </div>

      <Card>
        <div ref={staffRef} data-testid="prompt" data-expected={target} style={{ position: 'relative' }}>
          <Staff
            key={s.promptKey}
            clef={clef}
            width={STAFF_W}
            height={STAFF_H}
            layout="single"
            notes={[{ pitch: target, fill: last === 'correct' ? n.color : undefined, animation: uiAnim.drop }]}
            ariaLabel={clef === 'treble' ? t('read.trebleAria') : t('read.bassAria')}
          />
          {last === 'correct' && (
            <NoteTag
              key={s.tick}
              color={n.color}
              style={{
                position: 'absolute',
                left: `${((G.noteX + 26) / STAFF_W) * 100}%`,
                top: `${((noteY - 36) / STAFF_H) * 100}%`,
              }}
            >
              {tagName}!
            </NoteTag>
          )}
        </div>
      </Card>

      <div style={{ flex: 1 }} />

      <div style={{ textAlign: 'center', fontSize: 14, fontWeight: 800, color: '#3E7A4F' }}>
        {t(clef === 'treble' ? 'read.keysAround' : 'read.keysBelow', { do: solfegeName('C') })}
      </div>
      <Keyboard
        keys={def.keys}
        notation={labels.notation}
        subNotation={labels.subNotation ?? 'hidden'}
        showDots={labels.showDots}
        height={220}
        lit={last === 'correct' ? [target] : []}
        hint={s.hint}
        wobble={last === 'wrong' ? s.wrongKey : null}
        wobbleKey={s.tick}
        onKey={onKey}
      />

      {result && <KikiIsFull stars={result.stars} onSticker={() => go({ name: 'reward', result })} onAgain={again} />}
    </Stage>
  );
}

function KikiIsFull({ stars, onSticker, onAgain }: { stars: number; onSticker: () => void; onAgain: () => void }) {
  return (
    <div
      role="dialog"
      aria-label={t('read.full')}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 5,
        background: 'rgba(31,59,42,.55)',
        animation: 'rs-fade .3s ease both',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          background: '#FFFDF6',
          borderRadius: 30,
          padding: '22px 20px 20px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
          boxShadow: '0 8px 0 rgba(31,59,42,.25)',
          animation: 'ui-pop .5s cubic-bezier(.3,1.6,.5,1) .15s both',
        }}
      >
        <div className="amb" style={{ animation: 'rs-chirp 1.2s ease-in-out infinite', transformOrigin: '50% 100%' }}>
          <Kiki size={96} state="happy" />
        </div>
        <div style={{ fontSize: 30, fontWeight: 900 }}>{t('read.full')}</div>
        <div style={{ display: 'flex', gap: 10 }} role="img" aria-label={`${stars} stars`}>
          {Array.from({ length: stars }, (_, j) => (
            <div key={j} style={{ opacity: 0, animation: `rs-stamp .45s cubic-bezier(.3,1.4,.5,1) ${(0.7 + j * 0.26).toFixed(2)}s both` }}>
              <StarIcon size={54} />
            </div>
          ))}
        </div>
        <CtaButton size="md" onClick={onSticker} style={{ alignSelf: 'stretch' }}>
          {t('read.open')}
        </CtaButton>
        <PillButton size="sm" background="#CFE8B8" onClick={onAgain}>
          {t('read.again')}
        </PillButton>
      </div>
    </div>
  );
}
