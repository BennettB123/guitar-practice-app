import { playBuzz, playChime } from '../../audio/sounds';
import { GUITAR_STRINGS, noteNameToPitchClass, notesMatch } from '../../music/notes';
import type { Cleanup } from '../../router';
import { loadAppSettings } from '../../settings/appSettings';
import { FeedbackOverlay } from '../../ui/feedback';
import { BACK_ICON } from '../../ui/icons';
import { answerRowsMarkup } from '../shared/answerButtons';
import { attachOptionsMenu, GAME_ACTIONS, settingsDiffer } from '../shared/gameOptions';
import { loadSettings } from '../shared/settingsStore';
import {
  loadHideStringLetters,
  loadLayout,
  NOTE_IDENTIFIER_SETTINGS_KEY,
  noteIdentifierOptions,
  type LayoutChoice,
} from './options';
import { FRET_COUNT, generatePosition, type FretPosition } from './positionGenerator';

const CORRECT_FEEDBACK_MS = 800;
const WRONG_FEEDBACK_MS = 700;
const INLAY_FRETS = [3, 5, 7, 9];

type Orientation = 'horizontal' | 'vertical';

const landscapeQuery = () => window.matchMedia('(orientation: landscape)');

function resolveOrientation(choice: LayoutChoice): Orientation {
  if (choice !== 'auto') return choice;
  return landscapeQuery().matches ? 'horizontal' : 'vertical';
}

const gauge = (stringIndex: number) => `${1 + (5 - stringIndex) * 0.5}px`;
const showsNumber = (fret: number) => [...INLAY_FRETS, 12].includes(fret);

/**
 * Horizontal: strings are rows (high E on top, as in tab), frets are columns.
 * Vertical: strings are columns (low E on the left, as in a chord chart), frets are rows going down.
 */
function fretboardMarkup(orientation: Orientation): string {
  const vertical = orientation === 'vertical';
  // [row, column] for a string/fret, both 1-based grid lines. Column/row 1 holds labels or numbers.
  const area = (stringIndex: number, fret: number) =>
    vertical ? `${fret + 1}/${stringIndex + 2}` : `${6 - stringIndex}/${fret + 1}`;

  const parts: string[] = [];
  GUITAR_STRINGS.forEach((s, i) => {
    const labelArea = vertical ? `1/${i + 2}` : `${6 - i}/1`;
    parts.push(`<span class="nb-label" data-string="${i}" style="grid-area:${labelArea}">${s.shortName}</span>`);
    for (let fret = 1; fret <= FRET_COUNT; fret++) {
      parts.push(
        `<span class="nb-cell" data-string="${i}" data-fret="${fret}" style="grid-area:${area(i, fret)};--gauge:${gauge(i)}"></span>`,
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

export function renderIdentifierGame(root: HTMLElement): Cleanup {
  let settings = loadSettings(NOTE_IDENTIFIER_SETTINGS_KEY);
  let shuffle = loadAppSettings().shuffleAnswers;

  root.innerHTML = `
    <main class="screen game identifier">
      <header class="topbar">
        <a class="icon-btn" href="#/note-identifier" aria-label="Back to settings">${BACK_ICON}</a>
        <h1>Identify Note on Fretboard</h1>
        ${GAME_ACTIONS}
      </header>

      <section class="identifier-board">
        <p class="prompt-label">Which note is this?</p>
        <div class="position-text" id="position-text" aria-live="assertive">
          <div><span class="prompt-label">String</span><span class="position-big" id="text-string"></span></div>
          <div><span class="prompt-label">Fret</span><span class="position-big" id="text-fret"></span></div>
        </div>
        <div class="neck-holder" id="neck-holder"></div>
        <p class="position-hint" id="position-hint"></p>
      </section>

      <section class="answers" id="answers" aria-label="Answers"></section>
    </main>`;

  const main = root.querySelector<HTMLElement>('main')!;
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel);
  const scoreEl = $('#score')!;
  const attemptsEl = $('#attempts')!;
  const answers = $('#answers')!;
  const feedback = new FeedbackOverlay(main);

  let position: FretPosition = generatePosition(settings);
  let audio: AudioContext | null = null;
  let locked = false;
  let correct = 0;
  let attempts = 0;
  let nextTimer: number | undefined;
  let unlockTimer: number | undefined;
  let orientation: Orientation | null = null;

  const placeDot = () => {
    root.querySelectorAll('.nb-dot').forEach((d) => d.remove());
    const cell = $(`.nb-cell[data-string="${position.stringIndex}"][data-fret="${position.fret}"]`);
    if (!cell) return;
    const dot = document.createElement('span');
    dot.className = 'nb-dot';
    cell.append(dot);
  };

  /** Applies the display options. The neck is only rebuilt when its orientation actually changes. */
  const applyDisplay = () => {
    const textOnly = !!settings.hideFretboard;
    main.classList.toggle('text-only', textOnly);
    main.classList.toggle('hide-string-letters', loadHideStringLetters());
    $('#position-text')!.hidden = !textOnly;
    $('#neck-holder')!.hidden = textOnly;
    $('#position-hint')!.hidden = textOnly;

    const next = textOnly ? null : resolveOrientation(loadLayout());
    if (next === orientation) return;
    orientation = next;
    main.classList.toggle('neck-vertical', next === 'vertical');
    main.classList.toggle('neck-horizontal', next === 'horizontal');
    $('#neck-holder')!.innerHTML = next ? fretboardMarkup(next) : '';
    placeDot();
  };

  const renderAnswers = () => {
    answers.innerHTML = answerRowsMarkup(settings.naturalsOnly, shuffle);
  };

  const showPosition = () => {
    const stringName = GUITAR_STRINGS[position.stringIndex].name;
    $('#text-string')!.textContent = stringName;
    $('#text-fret')!.textContent = String(position.fret);
    root.querySelectorAll<HTMLElement>('.position-big').forEach((el) => {
      el.classList.remove('pop');
      void el.offsetWidth; // restart animation
      el.classList.add('pop');
    });
    $('#position-hint')!.textContent = `${stringName} string · fret ${position.fret}`;
    placeDot();
    renderAnswers();
  };

  const nextQuestion = () => {
    window.clearTimeout(nextTimer);
    window.clearTimeout(unlockTimer);
    position = generatePosition(settings, Math.random, position);
    showPosition();
    locked = false;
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
      nextTimer = window.setTimeout(nextQuestion, CORRECT_FEEDBACK_MS);
    } else {
      button.classList.add('wrong');
      playBuzz(audio);
      feedback.show('wrong', WRONG_FEEDBACK_MS);
      unlockTimer = window.setTimeout(() => (locked = false), WRONG_FEEDBACK_MS);
    }
    scoreEl.textContent = String(correct);
    attemptsEl.textContent = String(attempts);
  };

  // Buttons are re-rendered per question, so listen on the container.
  answers.addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button.answer');
    if (button) answer(button);
  });

  const menu = attachOptionsMenu(main, noteIdentifierOptions, {
    onClose: () => {
      const previous = settings;
      const wasShuffled = shuffle;
      settings = loadSettings(NOTE_IDENTIFIER_SETTINGS_KEY);
      shuffle = loadAppSettings().shuffleAnswers;
      applyDisplay();
      if (settingsDiffer(previous, settings, ['naturalsOnly', 'enabledStrings'])) nextQuestion();
      else if (shuffle !== wasShuffled) renderAnswers();
    },
  });

  // Auto layout: follow the phone as it rotates.
  const query = landscapeQuery();
  query.addEventListener('change', applyDisplay);

  applyDisplay();
  showPosition();

  return () => {
    window.clearTimeout(nextTimer);
    window.clearTimeout(unlockTimer);
    query.removeEventListener('change', applyDisplay);
    menu.dispose();
    feedback.dispose();
    void audio?.close();
  };
}
