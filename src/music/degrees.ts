import { mod12, type PitchClass } from './notes';

/** Scale degree of each semitone above the root, compared with the major scale. */
const DEGREES = [
  { number: 1, flat: false },
  { number: 2, flat: true },
  { number: 2, flat: false },
  { number: 3, flat: true },
  { number: 3, flat: false },
  { number: 4, flat: false },
  { number: 5, flat: true },
  { number: 5, flat: false },
  { number: 6, flat: true },
  { number: 6, flat: false },
  { number: 7, flat: true },
  { number: 7, flat: false },
] as const;

export type Degree = (typeof DEGREES)[number];

export function degreeOf(note: PitchClass, root: PitchClass): Degree {
  return DEGREES[mod12(note - root)];
}

export function degreeLabel(degree: Degree): string {
  return `${degree.flat ? '♭' : ''}${degree.number}`;
}
