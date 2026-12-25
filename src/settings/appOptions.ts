import { loadAppSettings, saveAppSettings, type AppSettings } from './appSettings';

const TOGGLES: { key: keyof AppSettings; label: string; hint: string; answerButtonsOnly?: boolean }[] = [
  { key: 'soundEffects', label: 'Sound effects', hint: 'Play a chime for right answers and a buzz for wrong ones' },
  {
    key: 'shuffleAnswers',
    label: 'Shuffle answer buttons',
    hint: "Mix up the order of the answer buttons for every question, so you can't find them by position",
    answerButtonsOnly: true,
  },
];

/** Card with the options shared by every game. Saves each change right away. */
export function mountAppOptions(root: HTMLElement, { answerButtons = true } = {}): void {
  const settings = loadAppSettings();
  root.innerHTML = `
    <section class="card">
      <h2>All games</h2>
      ${TOGGLES.filter((t) => answerButtons || !t.answerButtonsOnly)
        .map(
          (t) => `
      <label class="toggle-row">
        <span>
          <span class="toggle-label">${t.label}</span>
          <span class="toggle-hint">${t.hint}</span>
        </span>
        <input type="checkbox" class="toggle" data-app-setting="${t.key}" ${settings[t.key] ? 'checked' : ''} />
      </label>`,
        )
        .join('')}
    </section>`;
  root.querySelectorAll<HTMLInputElement>('[data-app-setting]').forEach((input) =>
    input.addEventListener('change', () =>
      saveAppSettings({ ...loadAppSettings(), [input.dataset.appSetting as keyof AppSettings]: input.checked }),
    ),
  );
}
