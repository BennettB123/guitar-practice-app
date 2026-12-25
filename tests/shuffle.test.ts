import { describe, expect, it } from 'vitest';
import { shuffled } from '../src/util/shuffle';

function seeded(seed: number) {
  return () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
}

describe('shuffled', () => {
  it('returns every item exactly once and leaves the input alone', () => {
    const input = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    const out = shuffled(input, seeded(1));
    expect([...out].sort()).toEqual(input);
    expect(input).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
  });

  it('produces different orders', () => {
    const rng = seeded(3);
    const orders = new Set(Array.from({ length: 50 }, () => shuffled(['A', 'B', 'C', 'D', 'E'], rng).join('')));
    expect(orders.size).toBeGreaterThan(20);
  });
});
