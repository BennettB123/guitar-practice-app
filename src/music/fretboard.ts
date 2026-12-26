import { GUITAR_STRINGS, mod12, type PitchClass } from './notes';

export const FRET_COUNT = 12;

/** Note at a fret (0 = open) on a string (index into GUITAR_STRINGS, 0 = low E). */
export function pitchClassAt(stringIndex: number, fret: number): PitchClass {
  return mod12(GUITAR_STRINGS[stringIndex].openMidi + fret);
}
