import { describe, expect, it } from 'vitest';
import { busiestMonth, placesPerDot, recapYearFor } from './recap';

describe('year in review', () => {
  it('looks back on the year through December and January only', () => {
    expect(recapYearFor(new Date(2026, 11, 6))).toBe(2026);
    expect(recapYearFor(new Date(2027, 0, 20))).toBe(2026);
    expect(recapYearFor(new Date(2026, 1, 1))).toBeNull();
    expect(recapYearFor(new Date(2026, 10, 30))).toBeNull();
  });

  it('finds the busiest month', () => {
    expect(busiestMonth([1, 0, 2, 0, 0, 0, 0, 3, 0, 0, 0, 0])).toBe(7);
    // Of two equal months, the earlier
    expect(busiestMonth([0, 2, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0])).toBe(1);
    expect(busiestMonth(Array(12).fill(0))).toBeNull();
  });

  it('makes a dot stand for more places when a month is full', () => {
    expect(placesPerDot([3, 12, 0])).toBe(1);
    expect(placesPerDot([13, 0])).toBe(2);
    expect(placesPerDot([40])).toBe(4);
    expect(placesPerDot(Array(12).fill(0))).toBe(1);
  });
});
