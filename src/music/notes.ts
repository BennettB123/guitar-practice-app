export type PitchClass = number; // 0 = C … 11 = B

export const NATURAL_NOTES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;

const LETTER_PITCH_CLASS: Record<string, PitchClass> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

/** Every playable note spelling used by the app: naturals plus a sharp AND flat for each black key. */
export const ACCIDENTAL_SPELLINGS: Record<PitchClass, [string, string]> = {
  1: ['C#', 'Db'],
  3: ['D#', 'Eb'],
  6: ['F#', 'Gb'],
  8: ['G#', 'Ab'],
  10: ['A#', 'Bb'],
};

export interface GuitarString {
  /** 1 = high E … 6 = low E (standard guitar numbering). */
  number: number;
  name: string;
  shortName: string;
  openMidi: number;
}

/** Standard tuning, ordered low → high. */
export const GUITAR_STRINGS: readonly GuitarString[] = [
  { number: 6, name: 'Low E', shortName: 'E', openMidi: 40 },
  { number: 5, name: 'A', shortName: 'A', openMidi: 45 },
  { number: 4, name: 'D', shortName: 'D', openMidi: 50 },
  { number: 3, name: 'G', shortName: 'G', openMidi: 55 },
  { number: 2, name: 'B', shortName: 'B', openMidi: 59 },
  { number: 1, name: 'High E', shortName: 'e', openMidi: 64 },
];

/** Parses names like "A", "A#", "Bb", "C♯", "D♭" into a pitch class. */
export function noteNameToPitchClass(name: string): PitchClass {
  const match = /^([A-Ga-g])([#♯b♭]*)$/.exec(name.trim());
  if (!match) throw new Error(`Invalid note name: ${name}`);
  let pc = LETTER_PITCH_CLASS[match[1].toUpperCase()];
  for (const ch of match[2]) pc += ch === '#' || ch === '♯' ? 1 : -1;
  return mod12(pc);
}

export function isNatural(name: string): boolean {
  return /^[A-G]$/.test(name);
}

/** Converts ASCII accidentals to proper musical symbols for display. */
export function displayNoteName(name: string): string {
  return name.replace('#', '♯').replace(/(?<=^[A-G])b/, '♭');
}

export function frequencyToMidi(frequency: number, a4 = 440): number {
  return 69 + 12 * Math.log2(frequency / a4);
}

export function midiToFrequency(midi: number, a4 = 440): number {
  return a4 * 2 ** ((midi - 69) / 12);
}

export interface DetectedNote {
  midi: number;
  pitchClass: PitchClass;
  octave: number;
  /** Deviation from the nearest equal-tempered note, -50…+50. */
  cents: number;
  /** Sharp spelling, e.g. "A#". */
  name: string;
}

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function frequencyToNote(frequency: number, a4 = 440): DetectedNote {
  const exact = frequencyToMidi(frequency, a4);
  const midi = Math.round(exact);
  const pitchClass = mod12(midi);
  return {
    midi,
    pitchClass,
    octave: Math.floor(midi / 12) - 1,
    cents: Math.round((exact - midi) * 100),
    name: SHARP_NAMES[pitchClass],
  };
}

/** True when the two notes are the same pitch class, regardless of spelling (A# == Bb) or octave. */
export function notesMatch(a: string | PitchClass, b: string | PitchClass): boolean {
  const pa = typeof a === 'number' ? mod12(a) : noteNameToPitchClass(a);
  const pb = typeof b === 'number' ? mod12(b) : noteNameToPitchClass(b);
  return pa === pb;
}

export function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}
