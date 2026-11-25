import type { View } from './router';
import { MODES } from './modes/registry';

export const renderHome: View = (root) => {
  root.innerHTML = `
    <main class="screen home">
      <header class="hero">
        <div class="hero-strings" aria-hidden="true">${'<span></span>'.repeat(6)}</div>
        <h1>Guitar Practice</h1>
        <p>Pick a mode and start playing</p>
      </header>
      <section class="mode-grid" aria-label="Practice modes">
        ${MODES.map(
          (m) => `
          <a class="mode-tile" href="#${m.entryPath}">
            <span class="mode-icon">${m.icon}</span>
            <span class="mode-title">${m.title}</span>
            <span class="mode-tagline">${m.tagline}</span>
          </a>`,
        ).join('')}
      </section>
    </main>`;
};
