import { playBuzz, playChime } from '../../audio/sounds';
import { displayNoteName, GUITAR_STRINGS, noteNameToPitchClass, notesMatch } from '../../music/notes';
import type { Cleanup } from '../../router';
import { FeedbackOverlay } from '../../ui/feedback';
import { BACK_ICON } from '../../ui/icons';
import { loadSettings } from '../shared/settingsStore';
import { FRET_COUNT, generatePosition, type FretPosition } from './positionGenerator';

export const NOTE_IDENTIFIER_SETTINGS_KEY = 'guitar-practice.note-identifier.settings';

const CORRECT_FEEDBACK_MS = 800;
const WRONG_FEEDBACK_MS = 700;
const NATURAL_ANSWERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const ACCIDENTAL_ANSWERS: [string, string][] = [
  ['A#', 'Bb'],
  ['C#', 'Db'],
  ['D#', 'Eb'],
  ['F#', 'Gb'],
  ['G#', 'Ab'],
];
const INLAY_FRETS = [3, 5, 7, 9];

function fretboardMarkup(): string {
  // High E on top, as seen when looking down at the neck / in tab.
  const rows = GUITAR_STRINGS.map((s, index) => ({ ...s, index })).reverse();
  const cells: string[] = [];
  rows.forEach((s, r) => {
    const row = r + 1;
    cells.push(`<span class="nb-label" style="grid-area:${row}/1">${s.shortName}</span>`);
    for (let fret = 1; fret <= FRET_COUNT; fret++) {
      cells.push(
        `<span class="nb-cell" data-string="${s.index}" data-fret="${fret}"
           style="grid-area:${row}/${fret + 1};--gauge:${1 + (5 - s.index) * 0.5}px"></span>`,
      );
    }
  });
  const inlays = [
    ...INLAY_FRETS.map((f) => `<i class="nb-inlay" style="grid-area:1/${f + 1}/7/${f + 2}"></i>`),
    `<i class="nb-inlay double" style="grid-area:1/13/7/14"></i>`,
  ];
  const numbers = Array.from(
    { length: FRET_COUNT },
    (_, i) =>
      `<span class="nb-num" style="grid-area:7/${i + 2}">${[...INLAY_FRETS, 12].includes(i + 1) ? i + 1 : ''}</span>`,
  );
  return `<div class="neck" role="img" aria-label="Guitar neck, frets 1 to 12">${inlays.join('')}${cells.join('')}${numbers.join('')}</div>`;
}

export function renderIdentifierGame(root: HTMLElement): Cleanup {
  const settings = loadSettings(NOTE_IDENTIFIER_SETTINGS_KEY);
  root.innerHTML = `
    <main class="screen game identifier">
      <header class="topbar">
        <a class="icon-btn" href="#/note-identifier" aria-label="Back to settings">${BACK_ICON}</a>
        <h1>Note Identifier</h1>
        <span class="score" aria-live="polite"><span id="score">0</span>/<span id="attempts">0</span></span>
      </header>

      <section class="identifier-board">
        <p class="prompt-label">Which note is this?</p>
        ${fretboardMarkup()}
        <p class="position-hint" id="position-hint"></p>
      </section>

      <section class="answers" aria-label="Answers">
        <div class="answer-row naturals">
          ${NATURAL_ANSWERS.map((n) => `<button class="answer" data-note="${n}">${n}</button>`).join('')}
        </div>
        ${
          settings.naturalsOnly
            ? ''
            : `<div class="answer-row accidentals">
                ${ACCIDENTAL_ANSWERS.map(
                  ([sharp, flat]) =>
                    `<button class="answer accidental" data-note="${sharp}" aria-label="${displayNoteName(sharp)} or ${displayNoteName(flat)}">
                       <span>${displayNoteName(sharp)}</span><span>${displayNoteName(flat)}</span>
                     </button>`,
                ).join('')}
              </div>`
        }
      </section>
    </main>`;

  const main = root.querySelector<HTMLElement>('main')!;
  const scoreEl = root.querySelector<HTMLElement>('#score')!;
  const attemptsEl = root.querySelector<HTMLElement>('#attempts')!;
  const hint = root.querySelector<HTMLElement>('#position-hint')!;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('.answer')];
  const feedback = new FeedbackOverlay(main);

  let position: FretPosition = generatePosition(settings);
  let audio: AudioContext | null = null;
  let locked = false;
  let correct = 0;
  let attempts = 0;
  let nextTimer: number | undefined;
  let unlockTimer: number | undefined;

  const showPosition = () => {
    root.querySelectorAll('.nb-dot').forEach((d) => d.remove());
    const cell = root.querySelector<HTMLElement>(
      `.nb-cell[data-string="${position.stringIndex}"][data-fret="${position.fret}"]`,
    )!;
    const dot = document.createElement('span');
    dot.className = 'nb-dot';
    cell.append(dot);
    hint.textContent = `${GUITAR_STRINGS[position.stringIndex].name} string · fret ${position.fret}`;
    buttons.forEach((b) => b.classList.remove('wrong', 'right'));
  };

  const answer = (button: HTMLButtonElement) => {
    if (locked || button.classList.contains('wrong')) return;
    // Created inside the tap so mobile browsers allow playback.
    audio ??= new AudioContext();
    void audio.resume();
    attempts++;
    locked = true;
    const isRight = notesMatch(noteNameToPitchClass(button.dataset.note!), position.pitchClass);
    if (isRight) {
      correct++;
      button.classList.add('right');
      playChime(audio);
      feedback.show('correct', CORRECT_FEEDBACK_MS);
      nextTimer = window.setTimeout(() => {
        position = generatePosition(settings, Math.random, position);
        showPosition();
        locked = false;
      }, CORRECT_FEEDBACK_MS);
    } else {
      button.classList.add('wrong');
      playBuzz(audio);
      feedback.show('wrong', WRONG_FEEDBACK_MS);
      unlockTimer = window.setTimeout(() => (locked = false), WRONG_FEEDBACK_MS);
    }
    scoreEl.textContent = String(correct);
    attemptsEl.textContent = String(attempts);
  };

  buttons.forEach((b) => b.addEventListener('click', () => answer(b)));
  showPosition();

  return () => {
    window.clearTimeout(nextTimer);
    window.clearTimeout(unlockTimer);
    feedback.dispose();
    void audio?.close();
  };
}
