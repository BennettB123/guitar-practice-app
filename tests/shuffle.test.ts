import { describe, expect, it } from 'vitest';
import { shuffled, shuffleChildren } from '../src/util/shuffle';

function seeded(seed: number) {
  return () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
}

/** Minimal stand-in for a DOM element: enough for shuffleChildren (children + append). */
class FakeGroup {
  children: string[];
  constructor(items: string[]) {
    this.children = [...items];
  }
  append(child: string) {
    this.children = [...this.children.filter((c) => c !== child), child];
  }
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

describe('shuffleChildren', () => {
  it('reorders each group on its own, keeping every child in its group', () => {
    const naturals = new FakeGroup(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
    const accidentals = new FakeGroup(['A#', 'C#', 'D#', 'F#', 'G#']);
    const rng = seeded(5);
    const seen = new Set<string>();
    for (let i = 0; i < 20; i++) {
      shuffleChildren([naturals, accidentals] as unknown as Element[], rng);
      expect([...naturals.children].sort()).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
      expect([...accidentals.children].sort()).toEqual(['A#', 'C#', 'D#', 'F#', 'G#']);
      seen.add(naturals.children.join(''));
    }
    expect(seen.size).toBeGreaterThan(10);
  });
});
