import { ACCIDENTAL_SPELLINGS, NATURAL_NOTES, noteNameToPitchClass, type PitchClass } from '../../music/notes';

import { activeStrings, type NoteSettings } from '../shared/settingsStore';

export type NoteFinderSettings = NoteSettings;

export interface Prompt {
  /** Index into GUITAR_STRINGS (0 = low E). */
  stringIndex: number;
  /** Note as it should be displayed, e.g. "A", "C#", "Bb". */
  noteName: string;
  pitchClass: PitchClass;
}

export type Rng = () => number;

const pick = <T>(items: readonly T[], rng: Rng): T => items[Math.floor(rng() * items.length)];

function randomNoteName(naturalsOnly: boolean, rng: Rng): string {
  if (naturalsOnly) return pick(NATURAL_NOTES, rng);
  // Choose a pitch class uniformly, then a random spelling so both sharps and flats appear.
  const pc = Math.floor(rng() * 12);
  const spellings = ACCIDENTAL_SPELLINGS[pc];
  if (!spellings) return NATURAL_NOTES.find((n) => noteNameToPitchClass(n) === pc)!;
  return pick(spellings, rng);
}

/** Generates a random string/note prompt, never repeating the previous prompt's pitch on the same string. */
export function generatePrompt(settings: NoteFinderSettings, rng: Rng = Math.random, previous?: Prompt): Prompt {
  const strings = activeStrings(settings);
  for (;;) {
    const stringIndex = strings[Math.floor(rng() * strings.length)];
    const noteName = randomNoteName(settings.naturalsOnly, rng);
    const pitchClass = noteNameToPitchClass(noteName);
    if (previous && previous.stringIndex === stringIndex && previous.pitchClass === pitchClass) continue;
    return { stringIndex, noteName, pitchClass };
  }
}
