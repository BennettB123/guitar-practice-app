import { navigate, type View } from '../../router';
import { activeSpecificIntervals, QUALITIES } from '../../music/intervals';
import type { KeySignatureStyle } from '../../music/keySignature';
import { GUITAR_STRINGS } from '../../music/notes';
import { BACK_ICON } from '../../ui/icons';
import { activeStrings, loadSettings, saveSettings } from './settingsStore';

export interface SettingsPageConfig {
  title: string;
  intro: string;
  storageKey: string;
  playPath: string;
  /** Show the "which strings to include" picker (string-based games only). */
  stringSelection?: boolean;
  /** Show the generic/specific intervals toggle (Interval Training). */
  intervalOptions?: boolean;
  /** Show the "Hide fretboard" toggle (Identify Note on Fretboard). */
  hideFretboardOption?: boolean;
  /** Show the key-signature style choice when sharps and flats are on (Identify Note on Clef). */
  keySignatureOption?: boolean;
  /** Overrides the hint under "Natural notes only". */
  naturalsHint?: string;
}

const KEY_STYLES: [KeySignatureStyle, string][] = [
  ['single', 'Single symbol'],
  ['random', 'Random key'],
];
const KEY_STYLE_HINTS: Record<KeySignatureStyle, string> = {
  single: "Only the note's own sharp or flat, placed in the key signature by the clef.",
  random: 'A random key signature that includes the sharp or flat. Natural notes can get one too.',
};

/** Pre-game options page shared by the note-based modes. */
export function createSettingsPage(config: SettingsPageConfig): View {
  return (root) => {
    const settings = loadSettings(config.storageKey);
    const enabled = new Set(activeStrings(settings));
    const qualities = new Set<string>(activeSpecificIntervals(settings).map((i) => i.quality!));
    let keyStyle: KeySignatureStyle = settings.keySignatureStyle ?? 'single';
    root.innerHTML = `
      <main class="screen settings">
        <header class="topbar">
          <a class="icon-btn" href="#/" aria-label="Back to home">${BACK_ICON}</a>
          <h1>${config.title}</h1>
          <span class="icon-btn spacer"></span>
        </header>

        <section class="card intro">
          <p>${config.intro}</p>
        </section>

        ${
          config.stringSelection
            ? `<section class="card">
          <h2>Strings</h2>
          <div class="string-picker" role="group" aria-label="Strings to include">
            ${GUITAR_STRINGS.map(
              (s, i) =>
                `<button type="button" class="string-chip" data-index="${i}" aria-pressed="${enabled.has(i)}"
                   aria-label="${s.name} string">${s.shortName}</button>`,
            ).join('')}
          </div>
          <p class="toggle-hint">Tap a string to include or exclude it. At least one must stay on.</p>
        </section>`
            : ''
        }

        <section class="card">
          <h2>Options</h2>
          <label class="toggle-row">
            <span>
              <span class="toggle-label">Natural notes only</span>
              <span class="toggle-hint">${config.naturalsHint ?? 'Only A, B, C, D, E, F, G (no sharps or flats)'}</span>
            </span>
            <input type="checkbox" class="toggle" id="naturals-only" ${settings.naturalsOnly ? 'checked' : ''} />
          </label>
          ${
            config.keySignatureOption
              ? `<div class="quality-options" id="key-signature-options" ${settings.naturalsOnly ? 'hidden' : ''}>
            <span class="toggle-label">Sharps and flats</span>
            <div class="chip-picker" role="radiogroup" aria-label="How sharps and flats are shown">
              ${KEY_STYLES.map(
                ([style, label]) =>
                  `<button type="button" class="string-chip quality-chip key-style-chip" role="radio" data-style="${style}"
                     aria-checked="${keyStyle === style}" aria-pressed="${keyStyle === style}">${label}</button>`,
              ).join('')}
            </div>
            <p class="toggle-hint" id="key-style-hint">${KEY_STYLE_HINTS[keyStyle]}</p>
          </div>`
              : ''
          }
          ${
            config.hideFretboardOption
              ? `<label class="toggle-row">
            <span>
              <span class="toggle-label">Hide fretboard</span>
              <span class="toggle-hint">Just show the string and fret number in large text</span>
            </span>
            <input type="checkbox" class="toggle" id="hide-fretboard" ${settings.hideFretboard ? 'checked' : ''} />
          </label>`
              : ''
          }
          ${
            config.intervalOptions
              ? `<label class="toggle-row">
            <span>
              <span class="toggle-label">Specific intervals</span>
              <span class="toggle-hint">Include the quality, e.g. "Minor 3rd of C" = E♭. Off: generic sizes only, e.g. "3rd of C" = E.</span>
            </span>
            <input type="checkbox" class="toggle" id="specific-intervals" ${settings.specificIntervals ? 'checked' : ''} />
          </label>
          <div class="quality-options" id="quality-options" ${settings.specificIntervals ? '' : 'hidden'}>
            <div class="chip-picker" role="group" aria-label="Interval qualities to include">
              ${QUALITIES.map(
                (q) => `<button type="button" class="string-chip quality-chip" data-quality="${q}" aria-pressed="${qualities.has(q)}">${q}</button>`,
              ).join('')}
            </div>
            <p class="toggle-hint">Tap a quality to include or exclude it. At least one must stay on.</p>
          </div>`
              : ''
          }
        </section>

        <button class="btn-primary" id="start">Start</button>
      </main>`;

    const naturals = root.querySelector<HTMLInputElement>('#naturals-only')!;
    const specific = root.querySelector<HTMLInputElement>('#specific-intervals');
    const hideFretboard = root.querySelector<HTMLInputElement>('#hide-fretboard');
    const save = () =>
      saveSettings(config.storageKey, {
        ...settings,
        naturalsOnly: naturals.checked,
        enabledStrings: [...enabled].sort((a, b) => a - b),
        specificIntervals: specific?.checked ?? settings.specificIntervals,
        enabledQualities: QUALITIES.filter((q) => qualities.has(q)),
        hideFretboard: hideFretboard?.checked ?? settings.hideFretboard,
        keySignatureStyle: keyStyle,
      });
    const keyOptions = root.querySelector<HTMLElement>('#key-signature-options');
    naturals.addEventListener('change', () => {
      if (keyOptions) keyOptions.hidden = naturals.checked;
      save();
    });
    root.querySelectorAll<HTMLButtonElement>('.key-style-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        keyStyle = chip.dataset.style as KeySignatureStyle;
        root.querySelectorAll<HTMLButtonElement>('.key-style-chip').forEach((c) => {
          const on = String(c === chip);
          c.setAttribute('aria-checked', on);
          c.setAttribute('aria-pressed', on);
        });
        root.querySelector('#key-style-hint')!.textContent = KEY_STYLE_HINTS[keyStyle];
        save();
      });
    });
    hideFretboard?.addEventListener('change', save);
    specific?.addEventListener('change', () => {
      root.querySelector<HTMLElement>('#quality-options')!.hidden = !specific.checked;
      save();
    });

    root.querySelectorAll<HTMLButtonElement>('.quality-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const quality = chip.dataset.quality!;
        if (qualities.has(quality)) {
          if (qualities.size === 1) return; // keep at least one quality on
          qualities.delete(quality);
        } else {
          qualities.add(quality);
        }
        chip.setAttribute('aria-pressed', String(qualities.has(quality)));
        save();
      });
    });

    root.querySelectorAll<HTMLButtonElement>('.string-chip[data-index]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const index = Number(chip.dataset.index);
        if (enabled.has(index)) {
          if (enabled.size === 1) return; // keep at least one string on
          enabled.delete(index);
        } else {
          enabled.add(index);
        }
        chip.setAttribute('aria-pressed', String(enabled.has(index)));
        save();
      });
    });
    root.querySelector('#start')!.addEventListener('click', () => {
      save();
      navigate(config.playPath);
    });
  };
}
