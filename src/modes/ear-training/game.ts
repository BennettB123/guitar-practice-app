import { playBuzz, playChime } from '../../audio/sounds';
import { IntervalPlayer, playEvenInSilentMode } from '../../audio/tones';
import {
  answerIntervals,
  earInterval,
  generateEarQuestion,
  midiName,
  type EarInterval,
  type EarQuestion,
} from '../../music/earIntervals';
import type { Cleanup } from '../../router';
import { loadAppSettings } from '../../settings/appSettings';
import { FeedbackOverlay } from '../../ui/feedback';
import { BACK_ICON } from '../../ui/icons';
import { shuffled } from '../../util/shuffle';
import { attachOptionsMenu, GAME_ACTIONS, settingsDiffer } from '../shared/gameOptions';
import { earTrainingOptions } from './options';
import { loadEarSettings } from './settings';

const CORRECT_FEEDBACK_MS = 1100;
const WRONG_FEEDBACK_MS = 700;

const PLAY_ICON = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>`;

const buttonMarkup = (c: EarInterval) =>
  `<button class="answer ear-answer" data-semitones="${c.semitones}" aria-label="${c.name}">
     <span>${c.label[0]}</span>${c.label[1] ? `<span>${c.label[1]}</span>` : ''}</button>`;

export function renderEarTrainingGame(root: HTMLElement): Cleanup {
  let settings = loadEarSettings();
  root.innerHTML = `
    <main class="screen game ear-game">
      <header class="topbar">
        <a class="icon-btn" href="#/ear-training" aria-label="Back to settings">${BACK_ICON}</a>
        <h1>Interval Ear Training</h1>
        ${GAME_ACTIONS}
      </header>

      <section class="prompt-card ear-card">
        <span class="prompt-label">Which interval is this?</span>
        <button class="btn-primary ear-play" id="play">${PLAY_ICON}<span id="play-label">Play</span></button>
        <p class="ear-reveal" id="reveal" aria-live="polite">Tap Play to hear two notes</p>
      </section>

      <section class="answers ear-answers" id="answers" aria-label="Answers"></section>
    </main>`;

  const main = root.querySelector<HTMLElement>('main')!;
  const playBtn = root.querySelector<HTMLButtonElement>('#play')!;
  const playLabel = root.querySelector<HTMLElement>('#play-label')!;
  const reveal = root.querySelector<HTMLElement>('#reveal')!;
  const scoreEl = root.querySelector<HTMLElement>('#score')!;
  const attemptsEl = root.querySelector<HTMLElement>('#attempts')!;
  const answers = root.querySelector<HTMLElement>('#answers')!;
  let shuffle = loadAppSettings().shuffleAnswers;
  /** Fresh buttons per question, in a new order when shuffling is on; the "over an octave" group stays separate. */
  const renderAnswers = () => {
    const choices = answerIntervals(settings);
    const grid = (group: EarInterval[]) =>
      `<div class="ear-answer-grid">${(shuffle ? shuffled(group) : group).map(buttonMarkup).join('')}</div>`;
    const compound = choices.filter((c) => c.semitones > 12);
    answers.innerHTML =
      grid(choices.filter((c) => c.semitones <= 12)) +
      (compound.length ? `<p class="ear-group-label">Over an octave</p>${grid(compound)}` : '');
  };
  const feedback = new FeedbackOverlay(main);

  let question: EarQuestion = generateEarQuestion(settings);
  let audio: AudioContext | null = null;
  let player: IntervalPlayer | null = null;
  let restoreSession: (() => void) | null = null;
  let heard = false;
  let locked = false;
  let correct = 0;
  let attempts = 0;
  let nextTimer: number | undefined;
  let unlockTimer: number | undefined;

  /** Audio has to start inside a tap on mobile, so this is only called from button handlers. */
  const ensureAudio = () => {
    if (!audio) {
      restoreSession = playEvenInSilentMode();
      audio = new AudioContext();
      player = new IntervalPlayer(audio);
    }
    void audio.resume();
    return audio;
  };

  const playQuestion = () => {
    ensureAudio();
    player!.play(question.first, question.second);
    heard = true;
    playLabel.textContent = 'Replay';
    main.classList.add('ear-played');
  };

  const nextQuestion = () => {
    window.clearTimeout(nextTimer);
    window.clearTimeout(unlockTimer);
    question = generateEarQuestion(settings, Math.random, question);
    renderAnswers();
    locked = false;
    if (!audio) return; // nothing played yet: wait for the first tap on Play
    reveal.textContent = '';
    heard = false;
    if (!menu.isOpen) playQuestion(); // otherwise it plays when the options close
  };

  const answer = (btn: HTMLButtonElement) => {
    if (locked || btn.classList.contains('wrong')) return;
    if (!heard) {
      playBtn.classList.remove('nudge');
      void playBtn.offsetWidth;
      playBtn.classList.add('nudge');
      return;
    }
    const ctx = ensureAudio();
    attempts++;
    locked = true;
    if (Number(btn.dataset.semitones) === question.semitones) {
      correct++;
      player!.stop();
      btn.classList.add('right');
      playChime(ctx);
      feedback.show('correct', CORRECT_FEEDBACK_MS);
      const arrow = question.second > question.first ? '↑' : '↓';
      reveal.textContent = `${earInterval(question.semitones).name} ${arrow} · ${midiName(question.first)} → ${midiName(question.second)}`;
      nextTimer = window.setTimeout(nextQuestion, CORRECT_FEEDBACK_MS);
    } else {
      btn.classList.add('wrong');
      playBuzz(ctx);
      feedback.show('wrong', WRONG_FEEDBACK_MS);
      unlockTimer = window.setTimeout(() => (locked = false), WRONG_FEEDBACK_MS);
    }
    scoreEl.textContent = String(correct);
    attemptsEl.textContent = String(attempts);
  };

  const menu = attachOptionsMenu(main, earTrainingOptions, {
    onOpen: () => player?.stop(),
    onClose: () => {
      const previous = settings;
      const wasShuffled = shuffle;
      settings = loadEarSettings();
      shuffle = loadAppSettings().shuffleAnswers;
      if (settingsDiffer(previous, settings, ['enabledIntervals', 'upwardOnly', 'twoOctaves'])) nextQuestion();
      else {
        if (shuffle !== wasShuffled) renderAnswers();
        if (audio && !heard) playQuestion();
      }
    },
  });

  renderAnswers();
  playBtn.addEventListener('click', playQuestion);
  answers.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button.answer');
    if (btn) answer(btn);
  });

  return () => {
    window.clearTimeout(nextTimer);
    window.clearTimeout(unlockTimer);
    menu.dispose();
    feedback.dispose();
    player?.stop();
    void (audio as AudioContext | null)?.close();
    restoreSession?.();
  };
}
