import { AudioEngine } from '../../audio/audioEngine';
import { NoteListener } from '../../audio/noteListener';
import { detectPitch, rms } from '../../audio/pitchDetector';
import { playBuzz, playChime } from '../../audio/sounds';
import { displayNoteName, frequencyToNote, GUITAR_STRINGS, notesMatch, type PitchClass } from '../../music/notes';
import type { Cleanup } from '../../router';
import { FeedbackOverlay } from '../../ui/feedback';
import { BACK_ICON } from '../../ui/icons';
import { attachOptionsMenu, GAME_ACTIONS, settingsDiffer } from '../shared/gameOptions';
import { loadSettings } from '../shared/settingsStore';
import { NOTE_FINDER_SETTINGS_KEY, noteFinderOptions } from './options';
import { generatePrompt, type Prompt } from './noteGenerator';


const ANALYSIS_INTERVAL_MS = 40;
const CORRECT_FEEDBACK_MS = 900;
const WRONG_FEEDBACK_MS = 750;
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Fretboard strings drawn top-to-bottom as seen in tab: high E on top. */
const STRINGS_TOP_DOWN = GUITAR_STRINGS.map((s, i) => ({ ...s, index: i })).reverse();

export function renderGame(root: HTMLElement): Cleanup {
  let settings = loadSettings(NOTE_FINDER_SETTINGS_KEY);
  root.innerHTML = `
    <main class="screen game">
      <header class="topbar">
        <a class="icon-btn" href="#/note-finder" aria-label="Back to settings">${BACK_ICON}</a>
        <h1>Play Note by String</h1>
        ${GAME_ACTIONS}
      </header>

      <section class="prompt-card" aria-live="assertive">
        <span class="prompt-label">Play</span>
        <span class="prompt-note" id="prompt-note"></span>
        <span class="prompt-string">on the <strong id="prompt-string"></strong> string</span>
      </section>

      <section class="fretboard" aria-hidden="true">
        <div class="inlays"><i class="none"></i><i></i><i></i><i class="double"></i></div>
        ${STRINGS_TOP_DOWN.map(
          (s) => `
          <div class="gstring" data-index="${s.index}" style="--gauge:${1 + (5 - s.index) * 0.55}px">
            <span class="gstring-label">${s.shortName}</span>
            <span class="gstring-line"></span>
          </div>`,
        ).join('')}
      </section>

      <section class="listen-panel">
        <div class="heard">
          <span class="heard-label">Hearing</span>
          <span class="heard-note" id="heard-note">–</span>
        </div>
        <div class="level"><span id="level-bar"></span></div>
        <button class="btn-secondary" id="skip">Skip</button>
      </section>

      <div class="overlay start-overlay" id="start-overlay">
        <div class="card">
          <p>Play Note by String listens to your guitar through the microphone.</p>
          <button class="btn-primary" id="start-mic">🎤 Start listening</button>
          <p class="error" id="mic-error" role="alert"></p>
        </div>
      </div>
    </main>`;

  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const promptNote = $('#prompt-note');
  const promptString = $('#prompt-string');
  const heardNote = $('#heard-note');
  const levelBar = $('#level-bar');
  const feedback = new FeedbackOverlay(root.querySelector('main')!);
  const scoreEl = $('#score');
  const attemptsEl = $('#attempts');

  let prompt: Prompt = generatePrompt(settings);
  let audio: AudioEngine | null = null;
  let judging = true;
  let correct = 0;
  let attempts = 0;
  let disposed = false;
  let analysisTimer: number | undefined;
  const timeouts = new Set<number>();
  const listener = new NoteListener();

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timeouts.delete(id);
      fn();
    }, ms);
    timeouts.add(id);
  };

  const showPrompt = () => {
    promptNote.textContent = displayNoteName(prompt.noteName);
    promptString.textContent = GUITAR_STRINGS[prompt.stringIndex].name;
    root.querySelectorAll<HTMLElement>('.gstring').forEach((el) => {
      el.classList.toggle('active', Number(el.dataset.index) === prompt.stringIndex);
    });
    promptNote.classList.remove('pop');
    void promptNote.offsetWidth; // restart animation
    promptNote.classList.add('pop');
  };

  const nextPrompt = () => {
    prompt = generatePrompt(settings, Math.random, prompt);
    showPrompt();
  };

  /** Spell a heard pitch class like the prompt when they match (so Bb isn't shown as A#). */
  const spell = (pc: PitchClass) => (notesMatch(pc, prompt.noteName) ? prompt.noteName : SHARP_NAMES[pc]);

  const judge = (played: PitchClass) => {
    if (!audio) return;
    attempts++;
    judging = false;
    if (notesMatch(played, prompt.pitchClass)) {
      correct++;
      playChime(audio.context);
      feedback.show('correct', CORRECT_FEEDBACK_MS);
      listener.suppressUntil(performance.now() + CORRECT_FEEDBACK_MS);
      later(() => {
        nextPrompt();
        judging = true;
      }, CORRECT_FEEDBACK_MS);
    } else {
      playBuzz(audio.context);
      feedback.show('wrong', WRONG_FEEDBACK_MS);
      listener.suppressUntil(performance.now() + WRONG_FEEDBACK_MS);
      later(() => (judging = true), WRONG_FEEDBACK_MS);
    }
    scoreEl.textContent = String(correct);
    attemptsEl.textContent = String(attempts);
  };

  const analyse = (engine: AudioEngine, buffer: Float32Array<ArrayBuffer>) => {
    engine.analyser.getFloatTimeDomainData(buffer);
    const level = rms(buffer);
    const pitch = detectPitch(buffer, engine.context.sampleRate);
    const note = pitch ? frequencyToNote(pitch.frequency) : null;

    levelBar.style.width = `${Math.min(100, level * 60)}%`;
    if (note) heardNote.textContent = displayNoteName(spell(note.pitchClass));
    heardNote.classList.toggle('dim', !note);

    const played = listener.push({ pitchClass: note?.pitchClass ?? null, rms: level, time: performance.now() });
    if (played !== null && judging && !menu.isOpen) judge(played);
  };

  const menu = attachOptionsMenu(root.querySelector('main')!, noteFinderOptions, {
    onClose: () => {
      const previous = settings;
      settings = loadSettings(NOTE_FINDER_SETTINGS_KEY);
      listener.suppressUntil(performance.now() + 200); // ignore anything still ringing
      if (settingsDiffer(previous, settings, ['naturalsOnly', 'enabledStrings'])) nextPrompt();
    },
  });

  $('#start-mic').addEventListener('click', async (e) => {
    const button = e.currentTarget as HTMLButtonElement;
    button.disabled = true;
    try {
      const engine = await AudioEngine.start();
      if (disposed) return engine.stop();
      audio = engine;
      $('#start-overlay').remove();
      const buffer = new Float32Array(engine.analyser.fftSize);
      analysisTimer = window.setInterval(() => analyse(engine, buffer), ANALYSIS_INTERVAL_MS);
    } catch (err) {
      $('#mic-error').textContent = err instanceof Error ? err.message : String(err);
      button.disabled = false;
    }
  });

  $('#skip').addEventListener('click', () => {
    if (!judging) return;
    listener.suppressUntil(performance.now() + 200);
    nextPrompt();
  });

  showPrompt();

  return () => {
    disposed = true;
    window.clearInterval(analysisTimer);
    timeouts.forEach((id) => window.clearTimeout(id));
    menu.dispose();
    feedback.dispose();
    audio?.stop();
  };
}
