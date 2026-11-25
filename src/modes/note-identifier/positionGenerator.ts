import { GUITAR_STRINGS, mod12, type PitchClass } from '../../music/notes';
import type { NoteSettings } from '../shared/settingsStore';

export const FRET_COUNT = 12;

export interface FretPosition {
  /** Index into GUITAR_STRINGS (0 = low E). */
  stringIndex: number;
  /** 1…FRET_COUNT. */
  fret: number;
  pitchClass: PitchClass;
}

const NATURAL_PITCH_CLASSES = new Set([0, 2, 4, 5, 7, 9, 11]);

export function pitchClassAt(stringIndex: number, fret: number): PitchClass {
  return mod12(GUITAR_STRINGS[stringIndex].openMidi + fret);
}

/** Picks a random fretted position, avoiding the previous one and (optionally) any sharp/flat notes. */
export function generatePosition(
  settings: NoteSettings,
  rng: () => number = Math.random,
  previous?: FretPosition,
): FretPosition {
  for (;;) {
    const stringIndex = Math.floor(rng() * GUITAR_STRINGS.length);
    const fret = 1 + Math.floor(rng() * FRET_COUNT);
    const pitchClass = pitchClassAt(stringIndex, fret);
    if (settings.naturalsOnly && !NATURAL_PITCH_CLASSES.has(pitchClass)) continue;
    if (previous && previous.stringIndex === stringIndex && previous.fret === fret) continue;
    return { stringIndex, fret, pitchClass };
  }
}
