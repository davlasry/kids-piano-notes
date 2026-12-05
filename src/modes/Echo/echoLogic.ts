import type { Pitch } from '../../core/notes';
import { t, tn } from '../../i18n';

/** Snapshot of a JEcho round, mirroring the board script's state. */
export interface EchoView {
  seq: Pitch[];
  /** Notes the kid has repeated correctly so far. */
  got: number;
  /** Index being sung, -1 when the singer is quiet. */
  singing: number;
  /** Short lead-in before the first note: already "listening", taps don't count yet. */
  cue: boolean;
  sung: boolean;
  won: boolean;
  /** A wrong tap is wobbling the waiting slot. */
  wrong: boolean;
  /** The newest correct slot pops (board `slotOn`). */
  fresh: boolean;
}

export type SlotAnim = 'wobble' | 'pop' | 'wait' | 'none';

export interface SlotView {
  filled: boolean;
  anim: SlotAnim;
  sparks: boolean;
}

export function isBusy(v: EchoView): boolean {
  return v.cue || v.singing >= 0;
}

export function slotView(v: EchoView, k: number): SlotView {
  const busy = isBusy(v);
  const filled = k < v.got || (busy && k <= v.singing);
  const fresh = k === v.got - 1 && v.fresh;
  const waiting = !filled && k === v.got && v.sung && !busy && !v.won;
  let anim: SlotAnim = 'none';
  if (v.wrong && k === v.got && !busy) anim = 'wobble';
  else if (fresh || (busy && k === v.singing)) anim = 'pop';
  else if (waiting) anim = 'wait';
  return { filled, anim, sparks: fresh && !busy };
}

export function echoTitle(v: EchoView, singer: string): string {
  if (v.won) return t('echo.perfect');
  if (isBusy(v)) return t('echo.listening');
  if (v.sung) return t('echo.yourTurn');
  return tn('echo.willSing', v.seq.length, { name: singer });
}

export function listenLabel(v: EchoView): string {
  if (v.won) return t('echo.newSong');
  return v.sung ? t('echo.hearAgain') : t('echo.listen');
}

export type TapResult = 'ignored' | 'partial' | 'complete' | 'wrong';

/** Board rule: taps while singing, before the first song, after a win, or while a wrong tap waits for the re-sing only play the note. */
export function judgeTap(v: EchoView, p: Pitch): TapResult {
  if (isBusy(v) || !v.sung || v.won || v.wrong) return 'ignored';
  if (v.seq[v.got] !== p) return 'wrong';
  return v.got + 1 >= v.seq.length ? 'complete' : 'partial';
}
