import type { View } from './router';
import { loadAppSettings, saveAppSettings } from './settings/appSettings';
import { BACK_ICON } from './ui/icons';

export const renderOptions: View = (root) => {
  const settings = loadAppSettings();
  root.innerHTML = `
    <main class="screen settings">
      <header class="topbar">
        <a class="icon-btn" href="#/" aria-label="Back to home">${BACK_ICON}</a>
        <h1>Options</h1>
        <span class="icon-btn spacer"></span>
      </header>

      <section class="card">
        <h2>Sound</h2>
        <label class="toggle-row">
          <span>
            <span class="toggle-label">Sound effects</span>
            <span class="toggle-hint">Play a chime for right answers and a buzz for wrong ones</span>
          </span>
          <input type="checkbox" class="toggle" id="sound-effects" ${settings.soundEffects ? 'checked' : ''} />
        </label>
      </section>
    </main>`;

  const soundEffects = root.querySelector<HTMLInputElement>('#sound-effects')!;
  soundEffects.addEventListener('change', () => saveAppSettings({ ...loadAppSettings(), soundEffects: soundEffects.checked }));
};
