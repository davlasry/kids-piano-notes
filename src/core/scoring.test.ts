import { progressDots, shouldHint, starsForMisses } from './scoring';

test('stars from misses, never 0', () => {
  expect([0, 1, 2, 4, 5, 50].map(starsForMisses)).toEqual([3, 3, 2, 2, 1, 1]);
});

test('progress dots', () => {
  expect(progressDots(5, 2)).toEqual(['done', 'done', 'current', 'todo', 'todo']);
  expect(progressDots(3, 3)).toEqual(['done', 'done', 'done']);
  expect(shouldHint(1)).toBe(false);
  expect(shouldHint(2)).toBe(true);
});
