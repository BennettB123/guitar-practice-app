import { FRET_COUNT, pitchClassAt } from '../../music/fretboard';
import type { PitchClass } from '../../music/notes';
import { activeStrings, type NoteSettings } from '../shared/settingsStore';

export interface FretPosition {
  /** Index into GUITAR_STRINGS (0 = low E). */
  stringIndex: number;
  /** 1…FRET_COUNT. */
  fret: number;
  pitchClass: PitchClass;
}

const NATURAL_PITCH_CLASSES = new Set([0, 2, 4, 5, 7, 9, 11]);

/** Picks a random fretted position on an enabled string, avoiding the previous one and (optionally) any sharp/flat notes. */
export function generatePosition(
  settings: NoteSettings,
  rng: () => number = Math.random,
  previous?: FretPosition,
): FretPosition {
  const strings = activeStrings(settings);
  for (;;) {
    const stringIndex = strings[Math.floor(rng() * strings.length)];
    const fret = 1 + Math.floor(rng() * FRET_COUNT);
    const pitchClass = pitchClassAt(stringIndex, fret);
    if (settings.naturalsOnly && !NATURAL_PITCH_CLASSES.has(pitchClass)) continue;
    if (previous && previous.stringIndex === stringIndex && previous.fret === fret) continue;
    return { stringIndex, fret, pitchClass };
  }
}
