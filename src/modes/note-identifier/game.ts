import { playBuzz, playChime } from '../../audio/sounds';
import { GUITAR_STRINGS, noteNameToPitchClass, notesMatch } from '../../music/notes';
import type { Cleanup } from '../../router';
import { loadAppSettings } from '../../settings/appSettings';
import { FeedbackOverlay } from '../../ui/feedback';
import { BACK_ICON, GEAR_ICON } from '../../ui/icons';
import { shuffleChildren } from '../../util/shuffle';
import { answerButtonsMarkup } from '../shared/answerButtons';
import { loadSettings } from '../shared/settingsStore';
import { FRET_COUNT, generatePosition, type FretPosition } from './positionGenerator';

export const NOTE_IDENTIFIER_SETTINGS_KEY = 'guitar-practice.note-identifier.settings';
/** In-game layout choice, kept separately from the pre-game settings. */
const LAYOUT_KEY = 'guitar-practice.note-identifier.layout';
const HIDE_STRING_LETTERS_KEY = 'guitar-practice.note-identifier.hide-string-letters';

const CORRECT_FEEDBACK_MS = 800;
const WRONG_FEEDBACK_MS = 700;
const INLAY_FRETS = [3, 5, 7, 9];

/** "auto" follows the screen: vertical when the phone is upright, horizontal when it's turned sideways. */
type LayoutChoice = 'auto' | 'horizontal' | 'vertical';
type Orientation = 'horizontal' | 'vertical';

const LAYOUT_OPTIONS: { value: LayoutChoice; label: string; hint: string }[] = [
  { value: 'auto', label: 'Auto', hint: 'Vertical when your phone is upright, horizontal when you turn it sideways' },
  { value: 'horizontal', label: 'Horizontal', hint: 'Neck runs left to right, high E on top (like tab)' },
  { value: 'vertical', label: 'Vertical', hint: 'Neck runs top to bottom, low E on the left (like a chord chart)' },
];

function loadLayout(): LayoutChoice {
  const saved = localStorage.getItem(LAYOUT_KEY);
  return saved === 'horizontal' || saved === 'vertical' ? saved : 'auto';
}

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
    parts.push(`<span class="nb-label" style="grid-area:${labelArea}">${s.shortName}</span>`);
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

function layoutPopupMarkup(choice: LayoutChoice, hideLetters: boolean): string {
  return `
    <div class="overlay options-overlay" id="options-overlay" hidden>
      <div class="card options-card" role="dialog" aria-modal="true" aria-labelledby="options-title">
        <h2 id="options-title">Fretboard layout</h2>
        <div class="layout-options" role="radiogroup" aria-label="Fretboard layout">
          ${LAYOUT_OPTIONS.map(
            (o) => `
            <label class="layout-option">
              <input type="radio" name="layout" value="${o.value}" ${o.value === choice ? 'checked' : ''} />
              <span>
                <span class="toggle-label">${o.label}</span>
                <span class="toggle-hint">${o.hint}</span>
              </span>
            </label>`,
          ).join('')}
        </div>
        <label class="toggle-row">
          <span>
            <span class="toggle-label">Hide string letters</span>
            <span class="toggle-hint">Blank out the E A D G B e labels on the neck</span>
          </span>
          <input type="checkbox" class="toggle" id="hide-string-letters" ${hideLetters ? 'checked' : ''} />
        </label>
        <button class="btn-primary" id="options-done">Done</button>
      </div>
    </div>`;
}

export function renderIdentifierGame(root: HTMLElement): Cleanup {
  const settings = loadSettings(NOTE_IDENTIFIER_SETTINGS_KEY);
  const textOnly = !!settings.hideFretboard;
  let layoutChoice = loadLayout();
  const hideLetters = localStorage.getItem(HIDE_STRING_LETTERS_KEY) === 'true';

  root.innerHTML = `
    <main class="screen game identifier ${textOnly ? 'text-only' : ''} ${hideLetters ? 'hide-string-letters' : ''}">
      <header class="topbar">
        <a class="icon-btn" href="#/note-identifier" aria-label="Back to settings">${BACK_ICON}</a>
        <h1>Identify Note on Fretboard</h1>
        <span class="topbar-actions">
          ${textOnly ? '' : `<button class="icon-btn" id="options-btn" aria-label="Fretboard options">${GEAR_ICON}</button>`}
          <span class="score" aria-live="polite"><span id="score">0</span>/<span id="attempts">0</span></span>
        </span>
      </header>

      <section class="identifier-board">
        <p class="prompt-label">Which note is this?</p>
        ${
          textOnly
            ? `<div class="position-text" aria-live="assertive">
                 <div><span class="prompt-label">String</span><span class="position-big" id="text-string"></span></div>
                 <div><span class="prompt-label">Fret</span><span class="position-big" id="text-fret"></span></div>
               </div>`
            : `<div class="neck-holder" id="neck-holder"></div>
               <p class="position-hint" id="position-hint"></p>`
        }
      </section>

      ${answerButtonsMarkup(settings.naturalsOnly)}
      ${textOnly ? '' : layoutPopupMarkup(layoutChoice, hideLetters)}
    </main>`;

  const main = root.querySelector<HTMLElement>('main')!;
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel);
  const scoreEl = $('#score')!;
  const attemptsEl = $('#attempts')!;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('.answer')];
  const shuffle = loadAppSettings().shuffleAnswers;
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

  /** Draws the neck for the current layout choice; only rebuilds when the orientation actually changes. */
  const applyLayout = () => {
    if (textOnly) return;
    const next = resolveOrientation(layoutChoice);
    if (next === orientation) return;
    orientation = next;
    main.classList.toggle('neck-vertical', next === 'vertical');
    main.classList.toggle('neck-horizontal', next === 'horizontal');
    $('#neck-holder')!.innerHTML = fretboardMarkup(next);
    placeDot();
  };

  const showPosition = () => {
    const stringName = GUITAR_STRINGS[position.stringIndex].name;
    if (textOnly) {
      $('#text-string')!.textContent = stringName;
      $('#text-fret')!.textContent = String(position.fret);
      root.querySelectorAll('.position-big').forEach((el) => {
        el.classList.remove('pop');
        void (el as HTMLElement).offsetWidth; // restart animation
        el.classList.add('pop');
      });
    } else {
      placeDot();
      $('#position-hint')!.textContent = `${stringName} string · fret ${position.fret}`;
    }
    buttons.forEach((b) => b.classList.remove('wrong', 'right'));
    if (shuffle) shuffleChildren(root.querySelectorAll('.answer-row'));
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

  // In-game layout popup.
  const overlay = $('#options-overlay');
  const closeOptions = () => {
    if (overlay) overlay.hidden = true;
  };
  $('#options-btn')?.addEventListener('click', () => {
    if (overlay) overlay.hidden = false;
  });
  $('#options-done')?.addEventListener('click', closeOptions);
  overlay?.addEventListener('click', (e) => {
    if (e.target === overlay) closeOptions(); // tap outside the card
  });
  root.querySelectorAll<HTMLInputElement>('input[name="layout"]').forEach((radio) =>
    radio.addEventListener('change', () => {
      layoutChoice = radio.value as LayoutChoice;
      localStorage.setItem(LAYOUT_KEY, layoutChoice);
      applyLayout();
    }),
  );
  $<HTMLInputElement>('#hide-string-letters')?.addEventListener('change', (e) => {
    const hide = (e.target as HTMLInputElement).checked;
    localStorage.setItem(HIDE_STRING_LETTERS_KEY, String(hide));
    main.classList.toggle('hide-string-letters', hide);
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') closeOptions();
  };
  document.addEventListener('keydown', onKey);

  // Auto layout: follow the phone as it rotates.
  const query = landscapeQuery();
  const onRotate = () => applyLayout();
  query.addEventListener('change', onRotate);

  applyLayout();
  showPosition();

  return () => {
    window.clearTimeout(nextTimer);
    window.clearTimeout(unlockTimer);
    query.removeEventListener('change', onRotate);
    document.removeEventListener('keydown', onKey);
    feedback.dispose();
    void audio?.close();
  };
}
