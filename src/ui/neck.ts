import { FRET_COUNT } from '../music/fretboard';
import { GUITAR_STRINGS } from '../music/notes';

const INLAY_FRETS = [3, 5, 7, 9];

export type Orientation = 'horizontal' | 'vertical';

export const landscapeQuery = () => window.matchMedia('(orientation: landscape)');

/** Vertical when the phone is upright, horizontal when it's turned sideways. */
export function screenOrientation(): Orientation {
  return landscapeQuery().matches ? 'horizontal' : 'vertical';
}

export interface NeckContent {
  /** Markup shown at the nut end of a string. Defaults to the string's letter. */
  label?: (stringIndex: number) => string;
  /** Markup placed on a string at a fret. */
  cell?: (stringIndex: number, fret: number) => string;
}

const gauge = (stringIndex: number) => `${1 + (5 - stringIndex) * 0.5}px`;
const showsNumber = (fret: number) => [...INLAY_FRETS, 12].includes(fret);

/**
 * Horizontal: strings are rows (high E on top, as in tab), frets are columns.
 * Vertical: strings are columns (low E on the left, as in a chord chart), frets are rows going down.
 */
export function neckMarkup(orientation: Orientation, content: NeckContent = {}): string {
  const { label = (i) => GUITAR_STRINGS[i].shortName, cell = () => '' } = content;
  const vertical = orientation === 'vertical';
  // [row, column] for a string/fret, both 1-based grid lines. Column/row 1 holds labels or numbers.
  const area = (stringIndex: number, fret: number) =>
    vertical ? `${fret + 1}/${stringIndex + 2}` : `${6 - stringIndex}/${fret + 1}`;

  const parts: string[] = [];
  GUITAR_STRINGS.forEach((_, i) => {
    const labelArea = vertical ? `1/${i + 2}` : `${6 - i}/1`;
    parts.push(`<span class="nb-label" data-string="${i}" style="grid-area:${labelArea}">${label(i)}</span>`);
    for (let fret = 1; fret <= FRET_COUNT; fret++) {
      parts.push(
        `<span class="nb-cell" data-string="${i}" data-fret="${fret}" style="grid-area:${area(i, fret)};--gauge:${gauge(i)}">${cell(i, fret)}</span>`,
      );
    }
  });
  for (const fret of [...INLAY_FRETS, 12]) {
    const span = vertical ? `${fret + 1}/2/${fret + 2}/8` : `1/${fret + 1}/7/${fret + 2}`;
    parts.unshift(`<i class="nb-inlay${fret === 12 ? ' double' : ''}" style="grid-area:${span}"></i>`);
  }
  for (let fret = 1; fret <= FRET_COUNT; fret++) {
    const numArea = vertical ? `${fret + 1}/1` : `7/${fret + 1}`;
    parts.push(`<span class="nb-num" style="grid-area:${numArea}">${showsNumber(fret) ? fret : ''}</span>`);
  }
  return `<div class="neck ${orientation}" role="img" aria-label="Guitar neck, frets 1 to 12">${parts.join('')}</div>`;
}
