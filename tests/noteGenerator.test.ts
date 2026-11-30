import { describe, expect, it } from 'vitest';
import { generatePrompt } from '../src/modes/note-finder/noteGenerator';
import { isNatural } from '../src/music/notes';

function seededRng(seed = 42) {
  return () => (seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32;
}

describe('generatePrompt', () => {
  it('only produces natural notes when naturalsOnly is set', () => {
    const rng = seededRng();
    for (let i = 0; i < 500; i++) {
      expect(isNatural(generatePrompt({ naturalsOnly: true }, rng).noteName)).toBe(true);
    }
  });

  it('produces naturals, sharps and flats (both spellings of the same note) otherwise', () => {
    const rng = seededRng();
    const names = new Set<string>();
    for (let i = 0; i < 2000; i++) names.add(generatePrompt({ naturalsOnly: false }, rng).noteName);
    expect(names).toContain('A');
    expect(names).toContain('A#');
    expect(names).toContain('Bb');
    expect([...names].sort()).toEqual(
      ['A', 'A#', 'Ab', 'B', 'Bb', 'C', 'C#', 'D', 'D#', 'Db', 'E', 'Eb', 'F', 'F#', 'G', 'G#', 'Gb'].sort(),
    );
  });

  it('uses all six strings', () => {
    const rng = seededRng();
    const strings = new Set<number>();
    for (let i = 0; i < 300; i++) strings.add(generatePrompt({ naturalsOnly: true }, rng).stringIndex);
    expect([...strings].sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('never repeats the same note on the same string back to back', () => {
    const rng = seededRng(7);
    let prev = generatePrompt({ naturalsOnly: true }, rng);
    for (let i = 0; i < 1000; i++) {
      const next = generatePrompt({ naturalsOnly: true }, rng, prev);
      expect(next.stringIndex === prev.stringIndex && next.pitchClass === prev.pitchClass).toBe(false);
      prev = next;
    }
  });

  it('only uses enabled strings', () => {
    const rng = seededRng(9);
    const strings = new Set<number>();
    for (let i = 0; i < 300; i++) {
      strings.add(generatePrompt({ naturalsOnly: true, enabledStrings: [0, 5] }, rng).stringIndex);
    }
    expect([...strings].sort()).toEqual([0, 5]);
  });

  it('falls back to all strings if none are enabled', () => {
    const rng = seededRng(2);
    const strings = new Set<number>();
    for (let i = 0; i < 300; i++) strings.add(generatePrompt({ naturalsOnly: true, enabledStrings: [] }, rng).stringIndex);
    expect(strings.size).toBe(6);
  });
});
