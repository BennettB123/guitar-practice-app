import { ACCIDENTAL_SPELLINGS, displayNoteName, NATURAL_NOTES, noteNameToPitchClass, type PitchClass } from '../../music/notes';
import type { GameOptions } from '../shared/gameOptions';

const SETTINGS_KEY = 'guitar-practice.learn-fretboard.settings';

export interface LearnFretboardSettings {
  naturalsOnly: boolean;
  /** Color notes by their scale degree above `root`. */
  colorNotes: boolean;
  root: PitchClass;
}

const DEFAULTS: LearnFretboardSettings = { naturalsOnly: false, colorNotes: false, root: 0 };

export function loadLearnFretboardSettings(): LearnFretboardSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<LearnFretboardSettings>;
    const settings = { ...DEFAULTS, ...saved };
    return Number.isInteger(settings.root) && settings.root >= 0 && settings.root < 12 ? settings : { ...settings, root: 0 };
  } catch {
    return { ...DEFAULTS };
  }
}

/** One name for a natural note; the sharp and flat names for the others. */
export function noteNames(note: PitchClass): string[] {
  const natural = NATURAL_NOTES.find((n) => noteNameToPitchClass(n) === note);
  return natural ? [natural] : ACCIDENTAL_SPELLINGS[note].map(displayNoteName);
}

function mount(root: HTMLElement): void {
  const settings = loadLearnFretboardSettings();
  root.innerHTML = `
    <section class="card">
      <h2>Notes</h2>
      <label class="toggle-row">
        <span>
          <span class="toggle-label">Natural notes only</span>
          <span class="toggle-hint">Only A, B, C, D, E, F, G (no sharps or flats)</span>
        </span>
        <input type="checkbox" class="toggle" id="naturals-only" ${settings.naturalsOnly ? 'checked' : ''} />
      </label>
      <label class="toggle-row">
        <span>
          <span class="toggle-label">Color the notes</span>
          <span class="toggle-hint">Rainbow colors by scale degree, starting with red on the root note</span>
        </span>
        <input type="checkbox" class="toggle" id="color-notes" ${settings.colorNotes ? 'checked' : ''} />
      </label>
      <div class="quality-options" id="root-options" ${settings.colorNotes ? '' : 'hidden'}>
        <span class="toggle-label">Root note</span>
        <div class="root-picker" role="radiogroup" aria-label="Root note">
          ${Array.from({ length: 12 }, (_, note) => {
            const names = noteNames(note);
            const on = note === settings.root;
            return `<button type="button" class="string-chip ear-interval-chip" role="radio" data-root="${note}"
              aria-checked="${on}" aria-pressed="${on}" aria-label="${names.join(' or ')}">${names.map((n) => `<span>${n}</span>`).join('')}</button>`;
          }).join('')}
        </div>
      </div>
    </section>`;

  const save = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  root.querySelector<HTMLInputElement>('#naturals-only')!.addEventListener('change', (e) => {
    settings.naturalsOnly = (e.target as HTMLInputElement).checked;
    save();
  });
  root.querySelector<HTMLInputElement>('#color-notes')!.addEventListener('change', (e) => {
    settings.colorNotes = (e.target as HTMLInputElement).checked;
    root.querySelector<HTMLElement>('#root-options')!.hidden = !settings.colorNotes;
    save();
  });
  const chips = root.querySelectorAll<HTMLButtonElement>('[data-root]');
  chips.forEach((chip) =>
    chip.addEventListener('click', () => {
      settings.root = Number(chip.dataset.root);
      chips.forEach((c) => {
        const on = String(c === chip);
        c.setAttribute('aria-checked', on);
        c.setAttribute('aria-pressed', on);
      });
      save();
    }),
  );
}

export const learnFretboardOptions: GameOptions = { mount, answerButtons: false, appOptions: false };
