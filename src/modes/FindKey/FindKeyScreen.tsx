import { useEffect, useRef } from 'react';
import { t } from '../../i18n';
import { audio } from '../../audio';
import { Leo } from '../../characters';
import { keyLabels } from '../../core/levels';
import { noteName, noteOf, parsePitch, type Pitch } from '../../core/notes';
import { useFx } from '../../fx';
import { useGameStore } from '../../state/store';
import { useNav } from '../../state/nav';
import { Card, IconButton, Keyboard, NoteTag, SpeechBubble, Stage, Staff, STAFF_PRESETS, staffY, uiAnim, type StaffGeometry } from '../../ui';
import type { ModeScreenProps } from '../types';
import { FeedDots } from './FeedDots';
import { useFindKeyRound } from './useFindKeyRound';
import { centerOf, svgPoint, useLater } from './useNoteSession';

const STAFF_W = 334;
const STAFF_H = 150;
/** JunglePlay staff: lines inset 10, clef at x 14 (JStaff's is 6 / 10). */
const GEOMETRY: StaffGeometry = { ...STAFF_PRESETS.kiki, lineInset: 10, trebleClef: { x: 14, size: 86 } };

export function FindKeyScreen({ level }: ModeScreenProps) {
  return <FindKeyGame key={level} level={level} />;
}

function FindKeyGame({ level }: ModeScreenProps) {
  const notation = useGameStore((s) => s.settings.notation);
  const actions = useGameStore((s) => s.actions);
  const go = useNav((s) => s.go);
  const fx = useFx();
  const later = useLater();
  const staffRef = useRef<HTMLDivElement>(null);
  const dotsRef = useRef<HTMLDivElement>(null);
  const leoRef = useRef<HTMLDivElement>(null);

  const s = useFindKeyRound(level, (misses) => {
    const result = actions.recordSession({ mode: 'findKey', level: s.def.index, misses });
    go({ name: 'reward', result });
  });
  const { target, last, def } = s;
  const n = noteOf(target);
  const noteY = staffY('treble', target, GEOMETRY);
  const labels = keyLabels(def.labels, notation);

  const sayName = () => audio.voice(`note.${notation === 'letters' ? 'letter' : 'solfege'}.${parsePitch(target).id}`);

  const promptRef = useRef(s.promptKey);
  promptRef.current = s.promptKey;
  useEffect(() => {
    if (s.promptKey > 0) {
      fx.emit('newPrompt');
      sayName();
      return;
    }
    audio.voice('say.feedLeo');
    const first = s.promptKey;
    later(() => {
      if (promptRef.current === first) sayName();
    }, 3400);
  }, [s.promptKey]);

  useEffect(() => {
    if (s.hint) fx.emit('hint', { pitch: s.hint });
  }, [s.hint, fx]);

  const onKey = (p: Pitch) => {
    const r = s.tap(p);
    if (r === 'ignored') return fx.emit('keyTap', { pitch: p });
    if (r === 'wrong') return fx.emit('wrong', { pitch: p });
    const head = svgPoint(staffRef.current?.querySelector('svg'), STAFF_W, GEOMETRY.noteX, noteY);
    fx.emit('correct', { pitch: p, color: n.color, at: head });
    const leo = leoRef.current?.getBoundingClientRect();
    fx.emit('feed', { animal: 'lion', at: leo ? { x: leo.left + leo.width / 2, y: leo.top + leo.height * 0.6 } : undefined });
    const step = s.fed + 1;
    later(() => {
      const dot = dotsRef.current?.querySelector(`[data-dot="${step - 1}"]`);
      fx.emit('starEarned', { at: head, target: centerOf(dot), step });
    }, 100);
  };

  const bubble = last === null ? t('findKey.want') : last === 'correct' ? t('findKey.yummy') : t('findKey.notThat');

  return (
    <Stage background="#DFF3D8" padding="56px 16px 24px" gap={14}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton
          icon="back"
          ariaLabel={t('back.map')}
          onClick={() => go({ name: 'map' })}
          style={{ boxShadow: '0 4px 0 rgba(31,59,42,0.15)' }}
        />
        <FeedDots ref={dotsRef} total={s.total} filled={s.fed} bumpKey={last === 'correct' ? s.tick : 0} />
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
        <div ref={leoRef} style={{ width: 120, height: 120, flexShrink: 0 }}>
          <Leo
            size={120}
            state={last === 'correct' ? 'eat' : last === 'wrong' ? 'hmm' : 'idle'}
            pulse={s.tick}
            onClick={sayName}
            aria-label={t('findKey.leoAria')}
          />
        </div>
        <SpeechBubble popKey={`${s.promptKey}-${s.tick}`} style={{ boxShadow: '0 5px 0 rgba(31,59,42,0.12)' }}>
          {bubble}
        </SpeechBubble>
      </div>

      <Card padding="8px 12px" style={{ boxShadow: '0 6px 0 rgba(31,59,42,0.15)' }}>
        <div ref={staffRef} data-testid="prompt" data-expected={target} style={{ position: 'relative' }}>
          <Staff
            key={s.promptKey}
            clef="treble"
            width={STAFF_W}
            height={STAFF_H}
            layout="single"
            geometry={GEOMETRY}
            notes={[{ pitch: target, fill: last === 'correct' ? n.color : undefined, animation: uiAnim.drop }]}
            ariaLabel={t('staff.oneNote', { note: noteName(n.id, notation) })}
          />
          <NoteTag
            key={`${s.promptKey}-${last === 'correct'}`}
            color={last === 'correct' ? n.color : '#F4EEDC'}
            animation={last === 'correct' ? undefined : uiAnim.pop}
            style={{
              position: 'absolute',
              left: `${((GEOMETRY.noteX + 26) / STAFF_W) * 100}%`,
              top: `${((noteY - 36) / STAFF_H) * 100}%`,
            }}
          >
            {noteName(n.id, notation)}
          </NoteTag>
        </div>
      </Card>

      <div style={{ flex: 1 }} />

      <Keyboard
        keys={def.keys}
        notation={labels.notation}
        subNotation={labels.subNotation ?? 'hidden'}
        // JunglePlay keys carry text only; dots appear once the text fades (dot level).
        showDots={labels.notation === 'hidden' && labels.showDots}
        height={230}
        lit={last === 'correct' ? [target] : []}
        hint={s.hint}
        wobble={last === 'wrong' ? s.wrongKey : null}
        wobbleKey={s.tick}
        onKey={onKey}
      />
    </Stage>
  );
}
