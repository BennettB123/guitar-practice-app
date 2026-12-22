import { displayNoteName } from './notes';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export interface EarInterval {
  semitones: number;
  name: string;
  /** Two-line label for answer buttons, e.g. ["Minor", "2nd"]. */
  label: [string, string];
}

const SIMPLE: [string, string][] = [
  ['Minor', '2nd'], ['Major', '2nd'], ['Minor', '3rd'], ['Major', '3rd'], ['Perfect', '4th'], ['Tritone', ''],
  ['Perfect', '5th'], ['Minor', '6th'], ['Major', '6th'], ['Minor', '7th'], ['Major', '7th'], ['Octave', ''],
];
const COMPOUND: [string, string][] = [
  ['Minor', '9th'], ['Major', '9th'], ['Minor', '10th'], ['Major', '10th'], ['Perfect', '11th'], ['Augmented', '11th'],
  ['Perfect', '12th'], ['Minor', '13th'], ['Major', '13th'], ['Minor', '14th'], ['Major', '14th'], ['Double', 'octave'],
];

const toInterval = (label: [string, string], semitones: number): EarInterval => ({
  semitones,
  label,
  name: label.filter(Boolean).join(' '),
});

/** The 12 intervals from a minor 2nd up to the octave, which the settings turn on and off. */
export const SIMPLE_INTERVALS: readonly EarInterval[] = SIMPLE.map((l, i) => toInterval(l, i + 1));
/** The same intervals an octave wider (minor 9th … double octave), used when two octaves are allowed. */
export const COMPOUND_INTERVALS: readonly EarInterval[] = COMPOUND.map((l, i) => toInterval(l, i + 13));
const ALL = [...SIMPLE_INTERVALS, ...COMPOUND_INTERVALS];

export function earInterval(semitones: number): EarInterval {
  return ALL[semitones - 1];
}

/** Intervals from the root to each other note of the scale, plus the octave. */
export const SCALE_PRESETS = {
  major: [2, 4, 5, 7, 9, 11, 12],
  minor: [2, 3, 5, 7, 8, 10, 12], // natural minor
  all: SIMPLE_INTERVALS.map((i) => i.semitones),
} as const;
export type ScalePreset = keyof typeof SCALE_PRESETS;

/** C4 to C6. */
export const LOWEST_MIDI = 60;
export const HIGHEST_MIDI = 84;

export interface EarSettings {
  /** Simple interval sizes (1–12 semitones) that may be asked. Never empty. */
  enabledIntervals: number[];
  /** First note always lower than the second. */
  upwardOnly: boolean;
  /** Also ask the compound version (an octave wider) of each enabled interval. */
  twoOctaves: boolean;
}

export interface EarQuestion {
  semitones: number;
  /** MIDI numbers of the two notes, in the order they are played. */
  first: number;
  second: number;
}

export type Rng = () => number;

/** Interval sizes that can come up, which are also the answer buttons, smallest first. */
export function answerIntervals(settings: EarSettings): EarInterval[] {
  const simple = [...settings.enabledIntervals].sort((a, b) => a - b);
  const sizes = settings.twoOctaves ? [...simple, ...simple.map((s) => s + 12)] : simple;
  return sizes.map(earInterval);
}

/** A random interval from the enabled ones, with both notes between C4 and C6. Avoids repeating the previous question. */
export function generateEarQuestion(settings: EarSettings, rng: Rng = Math.random, previous?: EarQuestion): EarQuestion {
  const sizes = answerIntervals(settings).map((i) => i.semitones);
  let question: EarQuestion;
  for (let tries = 0; ; tries++) {
    const semitones = sizes[Math.floor(rng() * sizes.length)];
    const low = LOWEST_MIDI + Math.floor(rng() * (HIGHEST_MIDI - semitones - LOWEST_MIDI + 1));
    const descending = !settings.upwardOnly && rng() < 0.5;
    question = descending
      ? { semitones, first: low + semitones, second: low }
      : { semitones, first: low, second: low + semitones };
    const repeat = previous && previous.first === question.first && previous.second === question.second;
    // Only C4–C6 fits a double octave, so a lone double octave has to repeat.
    if (!repeat || tries > 20) return question;
  }
}

/** Note name with octave, e.g. "C♯4". */
export function midiName(midi: number): string {
  return `${displayNoteName(NOTE_NAMES[midi % 12])}${Math.floor(midi / 12) - 1}`;
}
