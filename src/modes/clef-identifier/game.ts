import { playBuzz, playChime } from '../../audio/sounds';
import { describeKeySignature, keySignatureFor, type KeySignature } from '../../music/keySignature';
import { noteNameToPitchClass, notesMatch } from '../../music/notes';
import { generateStaffNote, type StaffNote } from '../../music/staff';
import type { Cleanup } from '../../router';
import { loadAppSettings } from '../../settings/appSettings';
import { FeedbackOverlay } from '../../ui/feedback';
import { BACK_ICON } from '../../ui/icons';
import { staffSvg } from '../../ui/staff';
import { answerRowsMarkup } from '../shared/answerButtons';
import { attachOptionsMenu, GAME_ACTIONS, settingsDiffer } from '../shared/gameOptions';
import { loadSettings } from '../shared/settingsStore';
import { CLEF_IDENTIFIER_SETTINGS_KEY, clefIdentifierOptions } from './options';


const CORRECT_FEEDBACK_MS = 800;
const WRONG_FEEDBACK_MS = 700;

export function renderClefIdentifierGame(root: HTMLElement): Cleanup {
  let settings = loadSettings(CLEF_IDENTIFIER_SETTINGS_KEY);
  root.innerHTML = `
    <main class="screen game clef-game">
      <header class="topbar">
        <a class="icon-btn" href="#/clef-identifier" aria-label="Back to settings">${BACK_ICON}</a>
        <h1>Identify Note on Clef</h1>
        ${GAME_ACTIONS}
      </header>

      <section class="staff-card">
        <p class="prompt-label">Which note is this?</p>
        <div class="staff-holder" id="staff"></div>
      </section>

      <section class="answers" id="answers" aria-label="Answers"></section>
    </main>`;

  const main = root.querySelector<HTMLElement>('main')!;
  const staff = root.querySelector<HTMLElement>('#staff')!;
  const scoreEl = root.querySelector<HTMLElement>('#score')!;
  const attemptsEl = root.querySelector<HTMLElement>('#attempts')!;
  const answers = root.querySelector<HTMLElement>('#answers')!;
  let shuffle = loadAppSettings().shuffleAnswers;
  const feedback = new FeedbackOverlay(main);

  let target: StaffNote = generateStaffNote(settings.naturalsOnly);
  let audio: AudioContext | null = null;
  let locked = false;
  let correct = 0;
  let attempts = 0;
  let nextTimer: number | undefined;
  let unlockTimer: number | undefined;

  const renderAnswers = () => {
    answers.innerHTML = answerRowsMarkup(settings.naturalsOnly, shuffle);
  };

  const showTarget = () => {
    if (settings.naturalsOnly) {
      staff.innerHTML = staffSvg(target, 'Note on a treble clef staff');
    } else {
      const keySignature: KeySignature | null = keySignatureFor(target, settings.keySignatureStyle ?? 'single');
      staff.innerHTML = staffSvg(target, `Note on a treble clef staff with ${describeKeySignature(keySignature)}`, { keySignature });
    }
    renderAnswers();
  };

  const nextQuestion = () => {
    window.clearTimeout(nextTimer);
    window.clearTimeout(unlockTimer);
    target = generateStaffNote(settings.naturalsOnly, Math.random, target);
    showTarget();
    locked = false;
  };

  const answer = (button: HTMLButtonElement) => {
    if (locked || button.classList.contains('wrong')) return;
    // Created inside the tap so mobile browsers allow playback.
    audio ??= new AudioContext();
    void audio.resume();
    attempts++;
    locked = true;
    if (notesMatch(noteNameToPitchClass(button.dataset.note!), target.pitchClass)) {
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
  const menu = attachOptionsMenu(main, clefIdentifierOptions, {
    onClose: () => {
      const previous = settings;
      const wasShuffled = shuffle;
      settings = loadSettings(CLEF_IDENTIFIER_SETTINGS_KEY);
      shuffle = loadAppSettings().shuffleAnswers;
      if (settingsDiffer(previous, settings, ['naturalsOnly', 'keySignatureStyle'])) nextQuestion();
      else if (shuffle !== wasShuffled) renderAnswers();
    },
  });
  showTarget();

  return () => {
    window.clearTimeout(nextTimer);
    window.clearTimeout(unlockTimer);
    menu.dispose();
    feedback.dispose();
    void audio?.close();
  };
}
