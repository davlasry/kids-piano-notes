import { CHORDS, isChordId, type ChordQuality } from './chords';
import type { LevelDef, RoundKind } from './levels';
import type { Pitch } from './notes';
import { createRng, type Rng } from './rng';
import { songById } from './songs';
import type { ChordId, Round, Verdict } from './types';

/** Round plus the extra data some modes need. Assignable to the shared `Round` contract. */
export interface GameRound extends Round {
  kind: RoundKind;
  /** pickChord: chord cards to choose from (includes the answer). */
  chordChoices?: ChordId[];
  /** quality: the answer (happy = major, sad = minor). */
  quality?: ChordQuality;
}

export function makeRounds(level: LevelDef, seed: number | string): GameRound[] {
  const rng = createRng(seed);
  const n = level.roundsPerSession;
  switch (level.kind) {
    case 'note':
      return drawNoRepeat(rng, level.pool, n).map((p) => ({ kind: 'note', prompt: p, choices: level.keys, expected: [p] }));
    case 'lesson':
      return level.pool.slice(0, n).map((p) => ({ kind: 'lesson', prompt: p, choices: level.keys, expected: [p] }));
    case 'sequence':
      return level.song ? songRounds(level, n) : echoRounds(level, rng, n);
    case 'chord':
      return chordOrder(level, rng, n).map((c) => ({ kind: 'chord', prompt: c, choices: level.keys, expected: [...CHORDS[c].pitches] }));
    case 'pickChord': {
      const pool = level.chords ?? [];
      return chordOrder(level, rng, n).map((c) => ({
        kind: 'pickChord',
        prompt: c,
        choices: level.keys,
        expected: [...CHORDS[c].pitches],
        chordChoices: rng.shuffle([c, ...rng.shuffle(pool.filter((x) => x !== c)).slice(0, 2)]),
      }));
    }
    case 'quality':
      return qualityOrder(level, rng, n).map((c) => ({
        kind: 'quality',
        prompt: c,
        choices: level.keys,
        expected: [...CHORDS[c].pitches],
        quality: CHORDS[c].quality,
      }));
  }
}

function songRounds(level: LevelDef, n: number): GameRound[] {
  const song = songById(level.song!);
  return Array.from({ length: n }, () => ({ kind: 'sequence', prompt: [...song.pitches], choices: level.keys, expected: [...song.pitches] }));
}

function echoRounds(level: LevelDef, rng: Rng, n: number): GameRound[] {
  const lengths = level.seqLengths ?? [];
  const out: GameRound[] = [];
  const bag = bagDrawer(rng, level.pool);
  for (let i = 0; i < n; i++) {
    const len = lengths[i] ?? lengths[lengths.length - 1] ?? 1;
    const prev = out[i - 1]?.expected;
    let seq: Pitch[] = [];
    for (let tries = 0; tries < 20; tries++) {
      seq = [];
      for (let k = 0; k < len; k++) seq.push(bag(seq[k - 1] ?? (k === 0 ? prev?.[prev.length - 1] : undefined)));
      if (!prev || seq.join() !== prev.join()) break;
    }
    out.push({ kind: 'sequence', prompt: seq, choices: level.keys, expected: [...seq] });
  }
  return out;
}

/** Shuffled-bag draws: covers the whole pool before repeating, never the same item twice in a row. */
function drawNoRepeat<T>(rng: Rng, pool: readonly T[], n: number): T[] {
  const draw = bagDrawer(rng, pool);
  const out: T[] = [];
  for (let i = 0; i < n; i++) out.push(draw(out[i - 1]));
  return out;
}

function bagDrawer<T>(rng: Rng, pool: readonly T[]): (avoid?: T) => T {
  if (pool.length === 0) throw new Error('empty pool');
  let bag: T[] = [];
  return (avoid) => {
    if (bag.length === 0) bag = rng.shuffle(pool);
    if (pool.length === 1) return bag.pop()!;
    let i = bag.findIndex((x) => x !== avoid);
    if (i === -1) {
      // Only `avoid` is left in the bag: top up with a fresh bag.
      bag = [...bag, ...rng.shuffle(pool)];
      i = bag.findIndex((x) => x !== avoid);
    }
    return bag.splice(i, 1)[0]!;
  };
}

function chordOrder(level: LevelDef, rng: Rng, n: number): ChordId[] {
  const pool = level.chords ?? [];
  const out = drawNoRepeat(rng, pool, n);
  // Levels that add Am must actually feature it.
  if (pool.includes('Am') && !out.includes('Am')) {
    const i = out.findIndex((_, k) => out[k - 1] !== 'Am' && out[k + 1] !== 'Am');
    out[i === -1 ? n - 1 : i] = 'Am';
  }
  return out;
}

/** Major/minor rounds: alternate qualities mostly, so a single minor chord still comes up ~half the time. */
function qualityOrder(level: LevelDef, rng: Rng, n: number): ChordId[] {
  const pool = level.chords ?? [];
  const majors = pool.filter((c) => CHORDS[c].quality === 'major');
  const minors = pool.filter((c) => CHORDS[c].quality === 'minor');
  if (!majors.length || !minors.length) return drawNoRepeat(rng, pool, n);
  const minorCount = Math.floor(n / 2) + (n % 2 && rng.next() < 0.5 ? 1 : 0);
  const flags = rng.shuffle(Array.from({ length: n }, (_, i) => i < minorCount));
  const major = bagDrawer(rng, majors);
  let lastMajor: ChordId | undefined;
  return flags.map((isMinor) => {
    if (isMinor) return rng.pick(minors);
    lastMajor = major(lastMajor);
    return lastMajor;
  });
}

function isChordRound(round: Round): boolean {
  const kind = (round as Partial<GameRound>).kind;
  if (kind) return kind === 'chord' || kind === 'pickChord' || kind === 'quality';
  return typeof round.prompt === 'string' && isChordId(round.prompt);
}

/**
 * Chord rounds: keys in any order; a wrong key → 'wrong', some right keys → 'partial', all → 'correct'.
 * Other rounds: input must be a prefix of `expected` ('partial') or equal it ('correct').
 */
export function judge(round: Round, input: Pitch[]): Verdict {
  if (isChordRound(round)) {
    if (input.some((p) => !round.expected.includes(p))) return 'wrong';
    return round.expected.every((p) => input.includes(p)) ? 'correct' : 'partial';
  }
  if (input.length > round.expected.length) return 'wrong';
  for (let i = 0; i < input.length; i++) if (input[i] !== round.expected[i]) return 'wrong';
  return input.length === round.expected.length ? 'correct' : 'partial';
}

/** pickChord: did the kid pick the chord that was played? */
export function judgeChordPick(round: GameRound, picked: ChordId): Verdict {
  return picked === round.prompt ? 'correct' : 'wrong';
}

/** quality: happy (major) vs sad (minor). */
export function judgeQuality(round: GameRound, picked: ChordQuality): Verdict {
  return picked === round.quality ? 'correct' : 'wrong';
}

/** Next key the kid should play (hint glow target); null when the round is complete. */
export function nextExpected(round: Round, input: Pitch[]): Pitch | null {
  if (isChordRound(round)) return round.expected.find((p) => !input.includes(p)) ?? null;
  return round.expected[input.length] ?? null;
}

/** Pitches to sound/show for the prompt (chord prompt → its 3 notes). */
export function promptPitches(round: Round): Pitch[] {
  const p = round.prompt;
  if (Array.isArray(p)) return p;
  if (isChordId(p)) return [...CHORDS[p].pitches];
  return [p];
}
