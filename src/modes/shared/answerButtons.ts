import { displayNoteName } from '../../music/notes';
import { shuffled } from '../../util/shuffle';

const NATURAL_ANSWERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const ACCIDENTAL_ANSWERS: [string, string][] = [
  ['A#', 'Bb'],
  ['C#', 'Db'],
  ['D#', 'Eb'],
  ['F#', 'Gb'],
  ['G#', 'Ab'],
];

/** The A–G answer buttons (plus a sharp/flat row unless `naturalsOnly`) used by the "identify" games. */
export function answerRowsMarkup(naturalsOnly: boolean, shuffle: boolean): string {
  const arrange = <T>(items: T[]) => (shuffle ? shuffled(items) : items);
  return `
      <div class="answer-row naturals">
        ${arrange(NATURAL_ANSWERS).map((n) => `<button class="answer" data-note="${n}">${n}</button>`).join('')}
      </div>
      ${
        naturalsOnly
          ? ''
          : `<div class="answer-row accidentals">
              ${arrange(ACCIDENTAL_ANSWERS).map(
                ([sharp, flat]) =>
                  `<button class="answer accidental" data-note="${sharp}" aria-label="${displayNoteName(sharp)} or ${displayNoteName(flat)}">
                     <span>${displayNoteName(sharp)}</span><span>${displayNoteName(flat)}</span>
                   </button>`,
              ).join('')}
            </div>`
      }`;
}
