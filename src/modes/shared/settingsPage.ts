import { navigate, type View } from '../../router';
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
}

/** Pre-game options page shared by the note-based modes. */
export function createSettingsPage(config: SettingsPageConfig): View {
  return (root) => {
    const settings = loadSettings(config.storageKey);
    const enabled = new Set(activeStrings(settings));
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
              <span class="toggle-hint">Only A, B, C, D, E, F, G (no sharps or flats)</span>
            </span>
            <input type="checkbox" class="toggle" id="naturals-only" ${settings.naturalsOnly ? 'checked' : ''} />
          </label>
        </section>

        <button class="btn-primary" id="start">Start</button>
      </main>`;

    const naturals = root.querySelector<HTMLInputElement>('#naturals-only')!;
    const save = () =>
      saveSettings(config.storageKey, {
        ...settings,
        naturalsOnly: naturals.checked,
        enabledStrings: [...enabled].sort((a, b) => a - b),
      });
    naturals.addEventListener('change', save);

    root.querySelectorAll<HTMLButtonElement>('.string-chip').forEach((chip) => {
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
