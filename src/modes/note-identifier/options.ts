import type { GameOptions } from '../shared/gameOptions';
import { createNoteOptions } from '../shared/noteOptions';

export const NOTE_IDENTIFIER_SETTINGS_KEY = 'guitar-practice.note-identifier.settings';
const LAYOUT_KEY = 'guitar-practice.note-identifier.layout';
const HIDE_STRING_LETTERS_KEY = 'guitar-practice.note-identifier.hide-string-letters';

/** "auto" follows the screen: vertical when the phone is upright, horizontal when it's turned sideways. */
export type LayoutChoice = 'auto' | 'horizontal' | 'vertical';

const LAYOUT_OPTIONS: { value: LayoutChoice; label: string; hint: string }[] = [
  { value: 'auto', label: 'Auto', hint: 'Vertical when your phone is upright, horizontal when you turn it sideways' },
  { value: 'horizontal', label: 'Horizontal', hint: 'Neck runs left to right, high E on top (like tab)' },
  { value: 'vertical', label: 'Vertical', hint: 'Neck runs top to bottom, low E on the left (like a chord chart)' },
];

export function loadLayout(): LayoutChoice {
  const saved = localStorage.getItem(LAYOUT_KEY);
  return saved === 'horizontal' || saved === 'vertical' ? saved : 'auto';
}

export function loadHideStringLetters(): boolean {
  return localStorage.getItem(HIDE_STRING_LETTERS_KEY) === 'true';
}

const mountNoteOptions = createNoteOptions({
  storageKey: NOTE_IDENTIFIER_SETTINGS_KEY,
  stringSelection: true,
  hideFretboardOption: true,
});

function mount(root: HTMLElement): void {
  mountNoteOptions(root);
  const choice = loadLayout();
  root.insertAdjacentHTML(
    'beforeend',
    `<section class="card" id="fretboard-options">
      <h2>Fretboard</h2>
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
        <input type="checkbox" class="toggle" id="hide-string-letters" ${loadHideStringLetters() ? 'checked' : ''} />
      </label>
    </section>`,
  );

  root.querySelectorAll<HTMLInputElement>('input[name="layout"]').forEach((radio) =>
    radio.addEventListener('change', () => localStorage.setItem(LAYOUT_KEY, radio.value)),
  );
  const letters = root.querySelector<HTMLInputElement>('#hide-string-letters')!;
  letters.addEventListener('change', () => localStorage.setItem(HIDE_STRING_LETTERS_KEY, String(letters.checked)));

  // Layout and letters mean nothing while the fretboard itself is hidden.
  const card = root.querySelector<HTMLElement>('#fretboard-options')!;
  const hideFretboard = root.querySelector<HTMLInputElement>('#hide-fretboard')!;
  const refresh = () => (card.hidden = hideFretboard.checked);
  hideFretboard.addEventListener('change', refresh);
  refresh();
}

export const noteIdentifierOptions: GameOptions = { mount, answerButtons: true };
