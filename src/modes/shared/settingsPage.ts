import { navigate, type View } from '../../router';
import { BACK_ICON } from '../../ui/icons';
import { loadSettings, saveSettings } from './settingsStore';

export interface SettingsPageConfig {
  title: string;
  intro: string;
  storageKey: string;
  playPath: string;
}

/** Pre-game options page shared by the note-based modes. */
export function createSettingsPage(config: SettingsPageConfig): View {
  return (root) => {
    const settings = loadSettings(config.storageKey);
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
    const save = () => saveSettings(config.storageKey, { ...settings, naturalsOnly: naturals.checked });
    naturals.addEventListener('change', save);
    root.querySelector('#start')!.addEventListener('click', () => {
      save();
      navigate(config.playPath);
    });
  };
}
