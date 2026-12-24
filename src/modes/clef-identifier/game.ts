import { playBuzz, playChime } from '../../audio/sounds';
import { describeKeySignature, keySignatureFor, type KeySignature } from '../../music/keySignature';
import { noteNameToPitchClass, notesMatch } from '../../music/notes';
import { generateStaffNote, type StaffNote } from '../../music/staff';
import type { Cleanup } from '../../router';
import { loadAppSettings } from '../../settings/appSettings';
import { FeedbackOverlay } from '../../ui/feedback';
import { BACK_ICON } from '../../ui/icons';
import { staffSvg } from '../../ui/staff';
import { shuffleChildren } from '../../util/shuffle';
import { answerButtonsMarkup } from '../shared/answerButtons';
import { loadSettings } from '../shared/settingsStore';

export const CLEF_IDENTIFIER_SETTINGS_KEY = 'guitar-practice.clef-identifier.settings';

const CORRECT_FEEDBACK_MS = 800;
const WRONG_FEEDBACK_MS = 700;

export function renderClefIdentifierGame(root: HTMLElement): Cleanup {
  const settings = loadSettings(CLEF_IDENTIFIER_SETTINGS_KEY);
  root.innerHTML = `
    <main class="screen game clef-game">
      <header class="topbar">
        <a class="icon-btn" href="#/clef-identifier" aria-label="Back to settings">${BACK_ICON}</a>
        <h1>Identify Note on Clef</h1>
        <span class="score" aria-live="polite"><span id="score">0</span>/<span id="attempts">0</span></span>
      </header>

      <section class="staff-card">
        <p class="prompt-label">Which note is this?</p>
        <div class="staff-holder" id="staff"></div>
      </section>

      ${answerButtonsMarkup(settings.naturalsOnly)}
    </main>`;

  const main = root.querySelector<HTMLElement>('main')!;
  const staff = root.querySelector<HTMLElement>('#staff')!;
  const scoreEl = root.querySelector<HTMLElement>('#score')!;
  const attemptsEl = root.querySelector<HTMLElement>('#attempts')!;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('.answer')];
  const shuffle = loadAppSettings().shuffleAnswers;
  const feedback = new FeedbackOverlay(main);

  let target: StaffNote = generateStaffNote(settings.naturalsOnly);
  let audio: AudioContext | null = null;
  let locked = false;
  let correct = 0;
  let attempts = 0;
  let nextTimer: number | undefined;
  let unlockTimer: number | undefined;

  const showTarget = () => {
    if (settings.naturalsOnly) {
      staff.innerHTML = staffSvg(target, 'Note on a treble clef staff');
    } else {
      const keySignature: KeySignature | null = keySignatureFor(target, settings.keySignatureStyle ?? 'single');
      staff.innerHTML = staffSvg(target, `Note on a treble clef staff with ${describeKeySignature(keySignature)}`, { keySignature });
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
    if (notesMatch(noteNameToPitchClass(button.dataset.note!), target.pitchClass)) {
      correct++;
      button.classList.add('right');
      playChime(audio);
      feedback.show('correct', CORRECT_FEEDBACK_MS);
      nextTimer = window.setTimeout(() => {
        target = generateStaffNote(settings.naturalsOnly, Math.random, target);
        showTarget();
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
  showTarget();

  return () => {
    window.clearTimeout(nextTimer);
    window.clearTimeout(unlockTimer);
    feedback.dispose();
    void audio?.close();
  };
}
