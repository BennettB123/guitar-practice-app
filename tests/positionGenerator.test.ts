import { describe, expect, it } from 'vitest';
import { generatePosition } from '../src/modes/note-identifier/positionGenerator';
import { pitchClassAt } from '../src/music/fretboard';
import { noteNameToPitchClass } from '../src/music/notes';

function seededRng(seed = 42) {
  return () => (seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32;
}

describe('pitchClassAt', () => {
  it('computes the note at a string/fret in standard tuning', () => {
    expect(pitchClassAt(0, 5)).toBe(noteNameToPitchClass('A')); // low E, 5th fret
    expect(pitchClassAt(1, 3)).toBe(noteNameToPitchClass('C')); // A string, 3rd fret
    expect(pitchClassAt(3, 3)).toBe(noteNameToPitchClass('Bb')); // G string, 3rd fret
    expect(pitchClassAt(4, 1)).toBe(noteNameToPitchClass('C')); // B string, 1st fret
    expect(pitchClassAt(5, 12)).toBe(noteNameToPitchClass('E')); // high E, 12th fret
  });
});

describe('generatePosition', () => {
  it('only lands on natural notes when naturalsOnly is set', () => {
    const rng = seededRng();
    for (let i = 0; i < 500; i++) {
      expect([0, 2, 4, 5, 7, 9, 11]).toContain(generatePosition({ naturalsOnly: true }, rng).pitchClass);
    }
  });

  it('covers every string, frets 1–12 and all 12 notes otherwise', () => {
    const rng = seededRng();
    const strings = new Set<number>();
    const frets = new Set<number>();
    const pcs = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const p = generatePosition({ naturalsOnly: false }, rng);
      strings.add(p.stringIndex);
      frets.add(p.fret);
      pcs.add(p.pitchClass);
      expect(p.pitchClass).toBe(pitchClassAt(p.stringIndex, p.fret));
    }
    expect(strings.size).toBe(6);
    expect([...frets].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(pcs.size).toBe(12);
  });

  it('never repeats the same position back to back', () => {
    const rng = seededRng(7);
    let prev = generatePosition({ naturalsOnly: false }, rng);
    for (let i = 0; i < 1000; i++) {
      const next = generatePosition({ naturalsOnly: false }, rng, prev);
      expect(next.stringIndex === prev.stringIndex && next.fret === prev.fret).toBe(false);
      prev = next;
    }
  });

  it('only uses enabled strings', () => {
    const rng = seededRng(11);
    const strings = new Set<number>();
    for (let i = 0; i < 500; i++) {
      strings.add(generatePosition({ naturalsOnly: false, enabledStrings: [1, 4] }, rng).stringIndex);
    }
    expect([...strings].sort()).toEqual([1, 4]);
  });

  it('works with a single enabled string without repeating a position', () => {
    const rng = seededRng(5);
    let prev = generatePosition({ naturalsOnly: true, enabledStrings: [2] }, rng);
    for (let i = 0; i < 300; i++) {
      const next = generatePosition({ naturalsOnly: true, enabledStrings: [2] }, rng, prev);
      expect(next.stringIndex).toBe(2);
      expect(next.fret).not.toBe(prev.fret);
      prev = next;
    }
  });
});
