/** JBridge river geometry (358×210). The board lays out 5 stones; other song lengths spread across the same span. */
export const BOARD_STONES: ReadonlyArray<readonly [number, number]> = [
  [10, 120],
  [80, 92],
  [150, 116],
  [220, 88],
  [292, 110],
];
const ZIGZAG_Y = [120, 92, 116, 88, 110, 96];
const FIRST_X = 10;
const LAST_X = 292;

export const FROG_START: readonly [number, number] = [10, 172];

export function stonePositions(count: number): Array<[number, number]> {
  if (count === BOARD_STONES.length) return BOARD_STONES.map(([x, y]) => [x, y]);
  if (count <= 1) return [[FIRST_X, ZIGZAG_Y[0]!]];
  const dx = (LAST_X - FIRST_X) / (count - 1);
  return Array.from({ length: count }, (_, i) => [Math.round(FIRST_X + i * dx), ZIGZAG_Y[i % ZIGZAG_Y.length]!]);
}

/** Frog top-left: on the bank before the first hop, else sitting on the stone it last reached. */
export function frogPosition(step: number, stones: ReadonlyArray<readonly [number, number]>): [number, number] {
  if (step <= 0) return [FROG_START[0], FROG_START[1]];
  const [x, y] = stones[Math.min(step, stones.length) - 1]!;
  return [x + 6, y - 24];
}

/** Board confetti strip: 16 pieces with staggered fall durations/delays. */
export function confettiPieces(colors: readonly string[]) {
  return Array.from({ length: 16 }, (_, i) => ({
    left: `${(i * 23) % 96}%`,
    color: colors[i % colors.length]!,
    animation: `fb-fall ${(1.2 + (i % 4) * 0.2).toFixed(2)}s cubic-bezier(.3,.2,.6,1) ${(0.5 + (i % 5) * 0.06).toFixed(2)}s both`,
  }));
}
