import { describe, expect, it } from 'vitest';
import { degreeLabel, degreeOf } from '../src/music/degrees';
import { noteNameToPitchClass as pc } from '../src/music/notes';

const labels = (root: string, notes: string[]) => notes.map((n) => degreeLabel(degreeOf(pc(n), pc(root))));

describe('degreeOf', () => {
  it('numbers a major scale 1 to 7', () => {
    expect(labels('C', ['C', 'D', 'E', 'F', 'G', 'A', 'B'])).toEqual(['1', '2', '3', '4', '5', '6', '7']);
    expect(labels('A', ['A', 'B', 'C#', 'D', 'E', 'F#', 'G#'])).toEqual(['1', '2', '3', '4', '5', '6', '7']);
  });

  it('flattens the 3rd, 6th and 7th of a natural minor scale', () => {
    expect(labels('A', ['A', 'B', 'C', 'D', 'E', 'F', 'G'])).toEqual(['1', '2', '♭3', '4', '5', '♭6', '♭7']);
  });

  it('labels the remaining notes as a flat 2nd and flat 5th', () => {
    expect(labels('C', ['Db', 'Gb'])).toEqual(['♭2', '♭5']);
  });
});
