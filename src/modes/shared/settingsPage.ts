import { navigate, type View } from '../../router';
import { BACK_ICON } from '../../ui/icons';
import { mountGameOptions, type GameOptions } from './gameOptions';

export interface SettingsPageConfig {
  title: string;
  intro: string;
  options: GameOptions;
  playPath: string;
}

/** Page shown before a game: what it is, all of its options, and Start. */
export function createSettingsPage(config: SettingsPageConfig): View {
  return (root) => {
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

        <div class="options-group" id="options"></div>

        <button class="btn-primary" id="start">Start</button>
      </main>`;
    mountGameOptions(root.querySelector<HTMLElement>('#options')!, config.options);
    root.querySelector('#start')!.addEventListener('click', () => navigate(config.playPath));
  };
}
