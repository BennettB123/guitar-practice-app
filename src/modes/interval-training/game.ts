import { playBuzz, playChime } from '../../audio/sounds';
import {
  generateIntervalQuestion,
  isCorrectAnswer,
  noteLabel,
  type IntervalQuestion,
  type Letter,
  type SpelledNote,
} from '../../music/intervals';
import type { Cleanup } from '../../router';
import { loadAppSettings } from '../../settings/appSettings';
import { FeedbackOverlay } from '../../ui/feedback';
import { BACK_ICON } from '../../ui/icons';
import { shuffled } from '../../util/shuffle';
import { attachOptionsMenu, GAME_ACTIONS, settingsDiffer } from '../shared/gameOptions';
import { loadSettings } from '../shared/settingsStore';
import { INTERVAL_TRAINING_SETTINGS_KEY, intervalTrainingOptions } from './options';


const CORRECT_FEEDBACK_MS = 800;
const WRONG_FEEDBACK_MS = 700;
/** Rows of the specific-interval answer grid, top to bottom. */
const ACCIDENTAL_ROWS: SpelledNote['accidental'][] = [1, 0, -1];
/** Same A–G order as the other games' answer buttons. */
const ANSWER_LETTERS: Letter[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

export function renderIntervalTrainingGame(root: HTMLElement): Cleanup {
  let settings = loadSettings(INTERVAL_TRAINING_SETTINGS_KEY);
  let shuffle = loadAppSettings().shuffleAnswers;
  root.innerHTML = `
    <main class="screen game interval-game">
      <header class="topbar">
        <a class="icon-btn" href="#/interval-training" aria-label="Back to settings">${BACK_ICON}</a>
        <h1>Interval Training</h1>
        ${GAME_ACTIONS}
      </header>

      <section class="prompt-card interval-card" aria-live="assertive">
        <span class="prompt-label">What is the</span>
        <span class="interval-name" id="interval-name"></span>
        <span class="interval-of">of</span>
        <span class="prompt-note" id="root-note"></span>
      </section>

      <section class="answers interval-answers" id="answers" aria-label="Answers"></section>
    </main>`;

  const main = root.querySelector<HTMLElement>('main')!;
  const intervalName = root.querySelector<HTMLElement>('#interval-name')!;
  const rootNote = root.querySelector<HTMLElement>('#root-note')!;
  const answers = root.querySelector<HTMLElement>('#answers')!;
  const scoreEl = root.querySelector<HTMLElement>('#score')!;
  const attemptsEl = root.querySelector<HTMLElement>('#attempts')!;
  const feedback = new FeedbackOverlay(main);

  let question: IntervalQuestion = generateIntervalQuestion(settings);
  let audio: AudioContext | null = null;
  let locked = false;
  let correct = 0;
  let attempts = 0;
  let nextTimer: number | undefined;
  let unlockTimer: number | undefined;

  const button = (note: SpelledNote) =>
    `<button class="answer${note.accidental ? ' accidental-choice' : ''}" data-letter="${note.letter}" data-accidental="${note.accidental}">${noteLabel(note)}</button>`;

  /** Fresh answer buttons for each question, in a new order when shuffling is on (columns stay aligned across rows). */
  const renderAnswers = () => {
    const specific = question.specific;
    answers.classList.toggle('specific', specific);
    answers.classList.toggle('generic', !specific);
    const letters = shuffle ? shuffled(ANSWER_LETTERS) : ANSWER_LETTERS;
    answers.innerHTML = specific
      ? ACCIDENTAL_ROWS.map(
          (accidental) =>
            `<div class="answer-row naturals">${letters.map((letter) => button({ letter, accidental })).join('')}</div>`,
        ).join('')
      : `<div class="answer-row naturals">${letters.map((letter) => button({ letter, accidental: 0 })).join('')}</div>`;
  };

  const showQuestion = () => {
    intervalName.textContent = question.interval.name;
    rootNote.textContent = noteLabel(question.root);
    rootNote.classList.remove('pop');
    void rootNote.offsetWidth; // restart animation
    rootNote.classList.add('pop');
    renderAnswers();
  };

  const nextQuestion = () => {
    window.clearTimeout(nextTimer);
    window.clearTimeout(unlockTimer);
    question = generateIntervalQuestion(settings, Math.random, question);
    showQuestion();
    locked = false;
  };

  const answer = (btn: HTMLButtonElement) => {
    if (locked || btn.classList.contains('wrong')) return;
    // Created inside the tap so mobile browsers allow playback.
    audio ??= new AudioContext();
    void audio.resume();
    attempts++;
    locked = true;
    const guess: SpelledNote = {
      letter: btn.dataset.letter as Letter,
      accidental: Number(btn.dataset.accidental) as SpelledNote['accidental'],
    };
    if (isCorrectAnswer(question, guess)) {
      correct++;
      btn.classList.add('right');
      playChime(audio);
      feedback.show('correct', CORRECT_FEEDBACK_MS);
      nextTimer = window.setTimeout(nextQuestion, CORRECT_FEEDBACK_MS);
    } else {
      btn.classList.add('wrong');
      playBuzz(audio);
      feedback.show('wrong', WRONG_FEEDBACK_MS);
      unlockTimer = window.setTimeout(() => (locked = false), WRONG_FEEDBACK_MS);
    }
    scoreEl.textContent = String(correct);
    attemptsEl.textContent = String(attempts);
  };

  // Buttons are re-rendered per question, so listen on the container.
  answers.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button.answer');
    if (btn) answer(btn);
  });
  const menu = attachOptionsMenu(main, intervalTrainingOptions, {
    onClose: () => {
      const previous = settings;
      const wasShuffled = shuffle;
      settings = loadSettings(INTERVAL_TRAINING_SETTINGS_KEY);
      shuffle = loadAppSettings().shuffleAnswers;
      if (settingsDiffer(previous, settings, ['naturalsOnly', 'specificIntervals', 'enabledQualities'])) nextQuestion();
      else if (shuffle !== wasShuffled) renderAnswers();
    },
  });
  showQuestion();

  return () => {
    window.clearTimeout(nextTimer);
    window.clearTimeout(unlockTimer);
    menu.dispose();
    feedback.dispose();
    void audio?.close();
  };
}
