import { AudioEngine } from '../../audio/audioEngine';
import { NoteListener } from '../../audio/noteListener';
import { detectPitch, rms } from '../../audio/pitchDetector';
import { playBuzz, playChime } from '../../audio/sounds';
import { displayNoteName, frequencyToNote, mod12, notesMatch } from '../../music/notes';
import { generateStaffNote, type StaffNote } from '../../music/staff';
import type { Cleanup } from '../../router';
import { FeedbackOverlay } from '../../ui/feedback';
import { BACK_ICON } from '../../ui/icons';
import { staffSvg } from '../../ui/staff';
import { attachOptionsMenu, GAME_ACTIONS, settingsDiffer } from '../shared/gameOptions';
import { loadSettings } from '../shared/settingsStore';
import { CLEF_PLAYER_SETTINGS_KEY, clefPlayerOptions } from './options';


const ANALYSIS_INTERVAL_MS = 40;
const CORRECT_FEEDBACK_MS = 900;
const WRONG_FEEDBACK_MS = 750;
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Hint shown when the right note was played in the wrong octave. */
function octaveHint(playedMidi: number, targetMidi: number): string {
  const octaves = Math.round((targetMidi - playedMidi) / 12);
  const amount = Math.abs(octaves) === 1 ? 'an octave' : `${Math.abs(octaves)} octaves`;
  return `Right note, wrong octave — play it ${amount} ${octaves > 0 ? 'higher' : 'lower'}`;
}

export function renderClefPlayerGame(root: HTMLElement): Cleanup {
  let settings = loadSettings(CLEF_PLAYER_SETTINGS_KEY);
  root.innerHTML = `
    <main class="screen game clef-game">
      <header class="topbar">
        <a class="icon-btn" href="#/clef-player" aria-label="Back to settings">${BACK_ICON}</a>
        <h1>Play Note on Clef</h1>
        ${GAME_ACTIONS}
      </header>

      <section class="staff-card">
        <p class="prompt-label">Play this note</p>
        <div class="staff-holder" id="staff"></div>
        <p class="clef-hint" id="hint" aria-live="polite"></p>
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
          <p>Play Note on Clef listens to your guitar through the microphone.</p>
          <button class="btn-primary" id="start-mic">🎤 Start listening</button>
          <p class="error" id="mic-error" role="alert"></p>
        </div>
      </div>
    </main>`;

  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const staff = $('#staff');
  const hint = $('#hint');
  const heardNote = $('#heard-note');
  const levelBar = $('#level-bar');
  const feedback = new FeedbackOverlay(root.querySelector('main')!);
  const scoreEl = $('#score');
  const attemptsEl = $('#attempts');

  let target: StaffNote = generateStaffNote(settings.naturalsOnly);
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

  const showTarget = () => {
    staff.innerHTML = staffSvg(target, 'Note to play on a treble clef staff');
    hint.textContent = '';
  };

  const nextTarget = () => {
    target = generateStaffNote(settings.naturalsOnly, Math.random, target);
    showTarget();
  };

  /** Spell a heard pitch class like the target when they match (so Bb isn't shown as A#). */
  const spell = (midi: number) => (notesMatch(midi, target.pitchClass) ? target.name : SHARP_NAMES[mod12(midi)]);

  const judge = (playedMidi: number) => {
    if (!audio) return;
    attempts++;
    judging = false;
    if (playedMidi === target.soundingMidi) {
      correct++;
      playChime(audio.context);
      feedback.show('correct', CORRECT_FEEDBACK_MS);
      listener.suppressUntil(performance.now() + CORRECT_FEEDBACK_MS);
      later(() => {
        nextTarget();
        judging = true;
      }, CORRECT_FEEDBACK_MS);
    } else {
      playBuzz(audio.context);
      feedback.show('wrong', WRONG_FEEDBACK_MS);
      hint.textContent = notesMatch(playedMidi, target.pitchClass) ? octaveHint(playedMidi, target.soundingMidi) : '';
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
    if (note) heardNote.textContent = displayNoteName(spell(note.midi));
    heardNote.classList.toggle('dim', !note);

    // Feed MIDI numbers (not pitch classes) so the octave has to match too.
    const played = listener.push({ pitchClass: note?.midi ?? null, rms: level, time: performance.now() });
    if (played !== null && judging && !menu.isOpen) judge(played);
  };

  const menu = attachOptionsMenu(root.querySelector('main')!, clefPlayerOptions, {
    onClose: () => {
      const previous = settings;
      settings = loadSettings(CLEF_PLAYER_SETTINGS_KEY);
      listener.suppressUntil(performance.now() + 200); // ignore anything still ringing
      if (settingsDiffer(previous, settings, ['naturalsOnly'])) nextTarget();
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
    nextTarget();
  });

  showTarget();

  return () => {
    disposed = true;
    window.clearInterval(analysisTimer);
    timeouts.forEach((id) => window.clearTimeout(id));
    menu.dispose();
    feedback.dispose();
    audio?.stop();
  };
}
