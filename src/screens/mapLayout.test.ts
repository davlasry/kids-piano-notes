import { JOURNEY } from '../core/journey';
import { mapFit, mapWindow, stopKind } from './mapLayout';

describe('mapWindow', () => {
  it('pages of 10 around the current stop', () => {
    expect(mapWindow(0)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(mapWindow(9)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(mapWindow(10)?.[0]).toBe(10);
    expect(mapWindow(10)).toHaveLength(10);
  });
  it('last page is shorter and shown once the path is finished', () => {
    const last = mapWindow(JOURNEY.length - 1);
    expect(last).toEqual([20, 21, 22, 23, 24, 25]);
    expect(mapWindow(null)).toEqual(last);
  });
});

describe('stopKind', () => {
  it('splits done / current / locked', () => {
    expect([4, 5, 6].map((i) => stopKind(i, 5))).toEqual(['done', 'current', 'locked']);
    expect(stopKind(25, null)).toBe('done');
  });
});

describe('mapFit', () => {
  it('is the identity at the 390×844 board size', () => {
    expect(mapFit(390, 844)).toMatchObject({ s: 1, x: 0, y: 0, barTop: 52, ctaBottom: 28 });
  });
  it('shrinks the band between top bar and CTA on short phones, centered', () => {
    const f = mapFit(360, 640);
    expect(f.s).toBeLessThan(1);
    expect(f.x).toBeCloseTo((360 - 390 * f.s) / 2);
    // board band 100..741 stays inside the space between the top bar and the CTA
    expect(f.y + 100 * f.s).toBeGreaterThanOrEqual(f.barTop + 48 - 0.01);
    expect(f.y + 741 * f.s).toBeLessThanOrEqual(640 - f.ctaBottom - 75 + 0.01);
  });
  it('grows to the width on big phones', () => {
    expect(mapFit(430, 932).s).toBeCloseTo(430 / 390);
  });
});
