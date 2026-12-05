import { createRng, hashSeed } from './rng';

test('same seed → same sequence; different seeds differ', () => {
  const a = createRng(42), b = createRng(42), c = createRng(43);
  const seq = (r: ReturnType<typeof createRng>) => Array.from({ length: 5 }, () => r.next());
  const sa = seq(a);
  expect(seq(b)).toEqual(sa);
  expect(seq(c)).not.toEqual(sa);
  expect(sa.every((x) => x >= 0 && x < 1)).toBe(true);
});

test('string seeds hash deterministically', () => {
  expect(hashSeed('abc')).toBe(hashSeed('abc'));
  expect(createRng('abc').next()).toBe(createRng('abc').next());
});

test('shuffle is a permutation and does not mutate', () => {
  const src = [1, 2, 3, 4, 5, 6];
  const out = createRng(1).shuffle(src);
  expect([...out].sort()).toEqual(src);
  expect(src).toEqual([1, 2, 3, 4, 5, 6]);
  expect(() => createRng(1).pick([])).toThrow();
});
