import { describe, expect, it } from 'vitest';
import { dbToGain, duckPlan, gainAt, gainToDb, MIX_DB } from './mix';

describe('dbToGain', () => {
  it('converts the bus levels', () => {
    expect(dbToGain(0)).toBe(1);
    expect(dbToGain(-6)).toBeCloseTo(0.501, 3);
    expect(dbToGain(MIX_DB.music)).toBeCloseTo(0.1259, 4);
    expect(gainToDb(dbToGain(-9))).toBeCloseTo(-9, 9);
    expect(gainToDb(0)).toBe(-Infinity);
  });
});

describe('duckPlan', () => {
  const floor = dbToGain(-8);

  it('ducks -8 dB in 80 ms, holds, releases over 400 ms', () => {
    const { points, holdUntil } = duckPlan(10, 11, 1);
    expect(holdUntil).toBe(11);
    expect(gainAt(points, 10)).toBe(1);
    expect(gainAt(points, 10.04)).toBeCloseTo((1 + floor) / 2, 5);
    expect(gainAt(points, 10.08)).toBeCloseTo(floor, 5);
    expect(gainAt(points, 10.9)).toBeCloseTo(floor, 5);
    expect(gainAt(points, 11.2)).toBeCloseTo((1 + floor) / 2, 5);
    expect(gainAt(points, 11.4)).toBe(1);
    expect(gainAt(points, 20)).toBe(1);
  });

  it('extends an earlier duck instead of shortening it', () => {
    const { holdUntil } = duckPlan(10, 10.2, floor, 12);
    expect(holdUntil).toBe(12);
  });

  it('does not dip again when already ducked', () => {
    const { points } = duckPlan(5, 6, floor);
    expect(points[1]!.t).toBe(5);
    expect(gainAt(points, 5.5)).toBeCloseTo(floor, 5);
  });

  it('hold shorter than attack still reaches the floor before releasing', () => {
    const { points, holdUntil } = duckPlan(0, 0.01, 1);
    expect(holdUntil).toBeCloseTo(0.08, 9);
    expect(gainAt(points, 0.08)).toBeCloseTo(floor, 5);
    expect(gainAt(points, 0.48)).toBeCloseTo(1, 9);
  });
});
