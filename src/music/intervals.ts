import { mod12 } from './notes';

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
export type Letter = (typeof LETTERS)[number];

const LETTER_SEMITONES: Record<Letter, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** A note spelled with a letter and an accidental: -1 = flat, 0 = natural, 1 = sharp. */
export interface SpelledNote {
  letter: Letter;
  accidental: -1 | 0 | 1;
}

export const QUALITIES = ['Minor', 'Major', 'Perfect', 'Augmented', 'Diminished'] as const;
export type Quality = (typeof QUALITIES)[number];

export interface Interval {
  /** Generic size: 2 = 2nd … 7th. */
  number: number;
  /** Only set for specific intervals. */
  quality?: Quality;
  /** Semitones above the root. Only set for specific (quality) intervals. */
  semitones?: number;
  /** Display name, e.g. "3rd" or "Minor 3rd". */
  name: string;
}

const ordinal = (n: number) => `${n}${n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

export const GENERIC_INTERVALS: readonly Interval[] = [2, 3, 4, 5, 6, 7].map((n) => ({ number: n, name: ordinal(n) }));

/** Every interval from the minor 2nd to the major 7th, including enharmonic names (e.g. Augmented 2nd = Minor 3rd). */
export const SPECIFIC_INTERVALS: readonly Interval[] = [
  { number: 2, semitones: 1, quality: 'Minor', name: 'Minor 2nd' },
  { number: 2, semitones: 2, quality: 'Major', name: 'Major 2nd' },
  { number: 3, semitones: 2, quality: 'Diminished', name: 'Diminished 3rd' },
  { number: 2, semitones: 3, quality: 'Augmented', name: 'Augmented 2nd' },
  { number: 3, semitones: 3, quality: 'Minor', name: 'Minor 3rd' },
  { number: 3, semitones: 4, quality: 'Major', name: 'Major 3rd' },
  { number: 4, semitones: 4, quality: 'Diminished', name: 'Diminished 4th' },
  { number: 3, semitones: 5, quality: 'Augmented', name: 'Augmented 3rd' },
  { number: 4, semitones: 5, quality: 'Perfect', name: 'Perfect 4th' },
  { number: 4, semitones: 6, quality: 'Augmented', name: 'Augmented 4th' },
  { number: 5, semitones: 6, quality: 'Diminished', name: 'Diminished 5th' },
  { number: 5, semitones: 7, quality: 'Perfect', name: 'Perfect 5th' },
  { number: 5, semitones: 8, quality: 'Augmented', name: 'Augmented 5th' },
  { number: 6, semitones: 8, quality: 'Minor', name: 'Minor 6th' },
  { number: 6, semitones: 9, quality: 'Major', name: 'Major 6th' },
  { number: 7, semitones: 9, quality: 'Diminished', name: 'Diminished 7th' },
  { number: 6, semitones: 10, quality: 'Augmented', name: 'Augmented 6th' },
  { number: 7, semitones: 10, quality: 'Minor', name: 'Minor 7th' },
  { number: 7, semitones: 11, quality: 'Major', name: 'Major 7th' },
];

/** Question roots: naturals, plus the sharp and flat spellings of each black key. */
const NATURAL_ROOTS: SpelledNote[] = LETTERS.map((letter) => ({ letter, accidental: 0 }));
const ACCIDENTAL_ROOTS: SpelledNote[] = (['C', 'D', 'F', 'G', 'A'] as Letter[])
  .map((l): SpelledNote => ({ letter: l, accidental: 1 }))
  .concat((['D', 'E', 'G', 'A', 'B'] as Letter[]).map((l): SpelledNote => ({ letter: l, accidental: -1 })));

export function noteLabel(note: SpelledNote): string {
  return `${note.letter}${note.accidental === 1 ? '♯' : note.accidental === -1 ? '♭' : ''}`;
}

/** The letter a generic interval lands on, e.g. a 3rd above C (or C♯) is E. */
export function letterAbove(root: Letter, number: number): Letter {
  return LETTERS[(LETTERS.indexOf(root) + number - 1) % 7];
}

/**
 * The correctly spelled note a specific interval above `root`, e.g. Minor 3rd of C = E♭
 * (not D♯). Returns null when the answer would need a double sharp or double flat.
 */
export function noteAbove(root: SpelledNote, semitones: number, number: number): SpelledNote | null {
  const letter = letterAbove(root.letter, number);
  const wanted = mod12(LETTER_SEMITONES[root.letter] + root.accidental + semitones);
  let accidental = mod12(wanted - LETTER_SEMITONES[letter]);
  if (accidental > 6) accidental -= 12;
  if (accidental < -1 || accidental > 1) return null;
  return { letter, accidental: accidental as -1 | 0 | 1 };
}

export interface IntervalQuestion {
  root: SpelledNote;
  interval: Interval;
  /** Generic questions only check the letter; specific ones check the full spelling. */
  answer: SpelledNote;
  specific: boolean;
}

export interface IntervalSettings {
  naturalsOnly: boolean;
  specificIntervals?: boolean;
  /** Qualities to ask about in specific mode. Omitted or empty = all. */
  enabledQualities?: string[];
}

/** The specific intervals allowed by the enabled qualities; never empty (falls back to all). */
export function activeSpecificIntervals(settings: IntervalSettings): Interval[] {
  const enabled = settings.enabledQualities ?? QUALITIES;
  const filtered = SPECIFIC_INTERVALS.filter((i) => enabled.includes(i.quality!));
  return filtered.length > 0 ? filtered : [...SPECIFIC_INTERVALS];
}

const pick = <T>(items: readonly T[], rng: () => number): T => items[Math.floor(rng() * items.length)];

export function generateIntervalQuestion(
  settings: IntervalSettings,
  rng: () => number = Math.random,
  previous?: IntervalQuestion,
): IntervalQuestion {
  const roots = settings.naturalsOnly ? NATURAL_ROOTS : [...NATURAL_ROOTS, ...ACCIDENTAL_ROOTS];
  const specific = !!settings.specificIntervals;
  const intervals = specific ? activeSpecificIntervals(settings) : GENERIC_INTERVALS;
  for (;;) {
    const root = pick(roots, rng);
    const interval = pick(intervals, rng);
    if (
      previous &&
      previous.interval.name === interval.name &&
      previous.root.letter === root.letter &&
      previous.root.accidental === root.accidental
    )
      continue;
    if (!specific) {
      return { root, interval, answer: { letter: letterAbove(root.letter, interval.number), accidental: 0 }, specific };
    }
    const answer = noteAbove(root, interval.semitones!, interval.number);
    if (answer) return { root, interval, answer, specific };
  }
}

/** True when `guess` answers the question: just the letter for generic intervals, exact spelling for specific. */
export function isCorrectAnswer(question: IntervalQuestion, guess: SpelledNote): boolean {
  if (guess.letter !== question.answer.letter) return false;
  return !question.specific || guess.accidental === question.answer.accidental;
}

/** Fisher–Yates shuffle (returns a new array). */
export function shuffled<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
