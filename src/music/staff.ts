import { noteNameToPitchClass, type PitchClass } from './notes';

/**
 * Guitar music is written on a treble clef one octave above where it sounds
 * (the "8" under the clef). So the open low E string (E2, MIDI 40) is written
 * as E3 hanging below three ledger lines, and the high E string's 12th fret
 * (E5, MIDI 76) is written as E6 on the third ledger line above the staff.
 */
export const GUITAR_TRANSPOSITION = 12;
export const LOWEST_SOUNDING_MIDI = 40; // open low E
export const HIGHEST_SOUNDING_MIDI = 76; // high E string, 12th fret

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
type Letter = (typeof LETTERS)[number];
export type Accidental = '' | '#' | 'b';

export interface StaffNote {
  letter: Letter;
  accidental: Accidental;
  /** Octave of the note as written on the staff (scientific pitch notation). */
  writtenOctave: number;
  /** MIDI number of the pitch the guitar actually produces. */
  soundingMidi: number;
  pitchClass: PitchClass;
  /** Name without octave, e.g. "F#", "Bb", "E". */
  name: string;
  /**
   * Vertical position on the staff in half-spaces: 0 = bottom line (E4),
   * 8 = top line (F5), negative below the staff, >8 above it.
   */
  staffPosition: number;
}

export type Rng = () => number;

/** Steps above C0 counting only letter names (C0 = 0, D0 = 1 … C1 = 7). */
const diatonicIndex = (letter: Letter, octave: number) => octave * 7 + LETTERS.indexOf(letter);
const BOTTOM_LINE = diatonicIndex('E', 4);

export function makeStaffNote(letter: Letter, accidental: Accidental, writtenOctave: number): StaffNote {
  const name = `${letter}${accidental}`;
  const natural = noteNameToPitchClass(letter);
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  const writtenMidi = (writtenOctave + 1) * 12 + natural + shift;
  return {
    letter,
    accidental,
    writtenOctave,
    soundingMidi: writtenMidi - GUITAR_TRANSPOSITION,
    pitchClass: noteNameToPitchClass(name),
    name,
    staffPosition: diatonicIndex(letter, writtenOctave) - BOTTOM_LINE,
  };
}

/** Every note from open low E to the high E string's 12th fret, in every spelling the app uses. */
export function staffNotesInRange(naturalsOnly: boolean): StaffNote[] {
  const notes: StaffNote[] = [];
  const accidentals: Accidental[] = naturalsOnly ? [''] : ['', '#', 'b'];
  for (let octave = 3; octave <= 6; octave++) {
    for (const letter of LETTERS) {
      for (const acc of accidentals) {
        // Skip enharmonic spellings of naturals (E#, Fb, B#, Cb): the app never uses them.
        if ((acc === '#' && (letter === 'E' || letter === 'B')) || (acc === 'b' && (letter === 'F' || letter === 'C')))
          continue;
        const note = makeStaffNote(letter, acc, octave);
        if (note.soundingMidi >= LOWEST_SOUNDING_MIDI && note.soundingMidi <= HIGHEST_SOUNDING_MIDI) notes.push(note);
      }
    }
  }
  return notes;
}

const NATURAL_POOL = staffNotesInRange(true);
const FULL_POOL = staffNotesInRange(false);

/** Picks a random note in the guitar's range, never the same written note twice in a row. */
export function generateStaffNote(naturalsOnly: boolean, rng: Rng = Math.random, previous?: StaffNote): StaffNote {
  const pool = naturalsOnly ? NATURAL_POOL : FULL_POOL;
  for (;;) {
    const note = pool[Math.floor(rng() * pool.length)];
    if (previous && note.soundingMidi === previous.soundingMidi) continue;
    return note;
  }
}
