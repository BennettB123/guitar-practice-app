import type { View } from './router';
import { mountAppOptions } from './settings/appOptions';
import { BACK_ICON } from './ui/icons';

export const renderOptions: View = (root) => {
  root.innerHTML = `
    <main class="screen settings">
      <header class="topbar">
        <a class="icon-btn" href="#/" aria-label="Back to home">${BACK_ICON}</a>
        <h1>Options</h1>
        <span class="icon-btn spacer"></span>
      </header>
      <div class="options-group" id="options"></div>
    </main>`;
  mountAppOptions(root.querySelector<HTMLElement>('#options')!);
};
