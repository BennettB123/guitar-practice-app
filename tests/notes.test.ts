import { describe, expect, it } from 'vitest';
import {
  displayNoteName,
  frequencyToNote,
  noteNameToPitchClass,
  notesMatch,
} from '../src/music/notes';

describe('note helpers', () => {
  it('maps note names (with sharps, flats and symbols) to pitch classes', () => {
    expect(noteNameToPitchClass('C')).toBe(0);
    expect(noteNameToPitchClass('A#')).toBe(10);
    expect(noteNameToPitchClass('Bb')).toBe(10);
    expect(noteNameToPitchClass('D♭')).toBe(1);
    expect(noteNameToPitchClass('Cb')).toBe(11);
    expect(noteNameToPitchClass('B#')).toBe(0);
    expect(() => noteNameToPitchClass('H')).toThrow();
  });

  it('treats enharmonic equivalents as matching', () => {
    expect(notesMatch('A#', 'Bb')).toBe(true);
    expect(notesMatch('Gb', 'F#')).toBe(true);
    expect(notesMatch('A#', 'B')).toBe(false);
    expect(notesMatch('Eb', frequencyToNote(311.13).pitchClass)).toBe(true);
  });

  it('converts frequency to note ignoring tuning drift under 50 cents', () => {
    expect(frequencyToNote(440)).toMatchObject({ name: 'A', octave: 4, cents: 0 });
    expect(frequencyToNote(82.41)).toMatchObject({ name: 'E', octave: 2 });
    expect(frequencyToNote(452)).toMatchObject({ name: 'A', cents: 47 });
    expect(frequencyToNote(454)).toMatchObject({ name: 'A#' });
  });

  it('formats accidentals with musical symbols', () => {
    expect(displayNoteName('A#')).toBe('A♯');
    expect(displayNoteName('Bb')).toBe('B♭');
    expect(displayNoteName('B')).toBe('B');
  });
});
