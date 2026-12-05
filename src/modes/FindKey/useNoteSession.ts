import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getLevel, type LevelDef } from '../../core/levels';
import type { Pitch } from '../../core/notes';
import { judge, makeRounds, nextExpected, type GameRound } from '../../core/rounds';
import { shouldHint } from '../../core/scoring';
import type { ModeId } from '../../core/types';

export type Last = 'correct' | 'wrong' | null;
export type TapResult = 'correct' | 'wrong' | 'ignored';

export interface NoteSessionState {
  index: number;
  /** Rounds answered correctly (= filled progress dots). */
  fed: number;
  missesThisRound: number;
  totalMisses: number;
  last: Last;
  wrongKey: Pitch | null;
  /** Bumped on every judged tap, to retrigger one-shot animations. */
  tick: number;
  /** Bumped when a new note is prompted (incl. restart), to replay the drop-in. */
  promptKey: number;
  done: boolean;
}

export interface NoteSessionOptions {
  mode: ModeId;
  level: number;
  /** Delay from a correct tap to the next prompt (board setTimeout). */
  nextMs: number;
  /** Delay from the last correct tap to `onEnd`. */
  endMs: number;
  onEnd: (totalMisses: number) => void;
}

export interface NoteSession extends NoteSessionState {
  def: LevelDef;
  rounds: GameRound[];
  round: GameRound;
  target: Pitch;
  total: number;
  /** Key to glow (2+ misses on this round), else null. */
  hint: Pitch | null;
  tap: (p: Pitch) => TapResult;
  restart: () => void;
}

const fresh = (promptKey: number): NoteSessionState => ({
  index: 0,
  fed: 0,
  missesThisRound: 0,
  totalMisses: 0,
  last: null,
  wrongKey: null,
  tick: 0,
  promptKey,
  done: false,
});

/** One-note-per-round session (Feed Leo, Feed Kiki): judge taps, count misses, pace the next prompt. */
export function useNoteSession({ mode, level, nextMs, endMs, onEnd }: NoteSessionOptions): NoteSession {
  const def = getLevel(mode, level);
  const [seed, setSeed] = useState(() => Date.now());
  const rounds = useMemo(() => makeRounds(def, seed), [def, seed]);
  const [s, setS] = useState<NoteSessionState>(() => fresh(0));
  const stateRef = useRef(s);
  stateRef.current = s;
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };

  const total = rounds.length;
  const round = rounds[Math.min(s.index, total - 1)]!;
  const target = round.expected[0]!;

  const tap = useCallback(
    (p: Pitch): TapResult => {
      const cur = stateRef.current;
      if (cur.done || cur.last === 'correct') return 'ignored';
      const r = rounds[cur.index]!;
      if (judge(r, [p]) === 'correct') {
        const fed = cur.fed + 1;
        const next = { ...cur, fed, last: 'correct' as const, missesThisRound: 0, wrongKey: null, tick: cur.tick + 1 };
        stateRef.current = next;
        setS(next);
        if (fed >= rounds.length) {
          later(() => {
            setS((x) => ({ ...x, done: true }));
            onEndRef.current(next.totalMisses);
          }, endMs);
        } else {
          later(
            () =>
              setS((x) => ({ ...x, index: x.index + 1, last: null, wrongKey: null, missesThisRound: 0, promptKey: x.promptKey + 1 })),
            nextMs,
          );
        }
        return 'correct';
      }
      const next = {
        ...cur,
        last: 'wrong' as const,
        wrongKey: p,
        missesThisRound: cur.missesThisRound + 1,
        totalMisses: cur.totalMisses + 1,
        tick: cur.tick + 1,
      };
      stateRef.current = next;
      setS(next);
      return 'wrong';
    },
    [rounds, nextMs, endMs],
  );

  const restart = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setSeed(Date.now());
    setS((x) => fresh(x.promptKey + 1));
  }, []);

  const hint = shouldHint(s.missesThisRound) && s.last !== 'correct' ? nextExpected(round, []) : null;

  return { ...s, def, rounds, round, target, total, hint, tap, restart };
}

/** Client-px center of a staff note head, given the rendered svg and its viewBox width. */
export function svgPoint(svg: Element | null | undefined, viewW: number, x: number, y: number): { x: number; y: number } | undefined {
  if (!svg) return undefined;
  const r = svg.getBoundingClientRect();
  const k = r.width / viewW;
  return { x: r.left + x * k, y: r.top + y * k };
}

export function centerOf(el: Element | null | undefined): { x: number; y: number } | undefined {
  if (!el) return undefined;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** setTimeout that is cleared when the component unmounts. */
export function useLater(): (fn: () => void, ms: number) => void {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
}
