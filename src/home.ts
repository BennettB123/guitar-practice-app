import type { View } from './router';
import { MODES, SECTIONS } from './modes/registry';
import { GEAR_ICON } from './ui/icons';

export const renderHome: View = (root) => {
  root.innerHTML = `
    <main class="screen home">
      <header class="hero">
        <div class="hero-strings" aria-hidden="true">${'<span></span>'.repeat(6)}</div>
        <h1>Guitar Practice</h1>
        <p>Pick a mode and start playing</p>
        <a class="icon-btn options-link" href="#/options" aria-label="Options">${GEAR_ICON}</a>
      </header>
      ${SECTIONS.map((s) => {
        const modes = MODES.filter((m) => m.section === s.id);
        if (modes.length === 0) return '';
        return `
      <section class="mode-section" aria-labelledby="section-${s.id}">
        <h2 class="section-title" id="section-${s.id}">${s.title}</h2>
        <div class="mode-grid">
          ${modes
            .map(
              (m) => `
          <a class="mode-tile" href="#${m.entryPath}">
            <span class="mode-icon">${m.icon}</span>
            <span class="mode-title">${m.title}</span>
            <span class="mode-tagline">${m.tagline}</span>
          </a>`,
            )
            .join('')}
        </div>
      </section>`;
      }).join('')}
    </main>`;
};
