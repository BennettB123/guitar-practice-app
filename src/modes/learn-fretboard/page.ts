import { degreeLabel, degreeOf } from '../../music/degrees';
import { pitchClassAt } from '../../music/fretboard';
import { mod12, type PitchClass } from '../../music/notes';
import type { Cleanup } from '../../router';
import { BACK_ICON } from '../../ui/icons';
import { landscapeQuery, neckMarkup, screenOrientation } from '../../ui/neck';
import { attachOptionsMenu, OPTIONS_BUTTON } from '../shared/gameOptions';
import { learnFretboardOptions, loadLearnFretboardSettings, noteNames } from './options';

export function renderLearnFretboard(root: HTMLElement): Cleanup {
  root.innerHTML = `
    <main class="screen game identifier learn-fretboard">
      <header class="topbar">
        <a class="icon-btn" href="#/" aria-label="Back to home">${BACK_ICON}</a>
        <h1>Learn the Fretboard</h1>
        ${OPTIONS_BUTTON}
      </header>
      <section class="identifier-board">
        <div class="neck-holder" id="neck-holder"></div>
        <div class="degree-legend" id="legend" aria-label="Color key"></div>
      </section>
    </main>`;
  const main = root.querySelector<HTMLElement>('main')!;
  const holder = root.querySelector<HTMLElement>('#neck-holder')!;
  const legend = root.querySelector<HTMLElement>('#legend')!;

  const render = () => {
    const settings = loadLearnFretboardSettings();
    const isShown = (note: PitchClass) => !settings.naturalsOnly || noteNames(note).length === 1;

    const dot = (note: PitchClass) => {
      if (!isShown(note)) return '';
      const names = noteNames(note);
      const classes = ['note-dot'];
      if (names.length > 1) classes.push('two-names');
      if (settings.colorNotes) {
        const degree = degreeOf(note, settings.root);
        classes.push(`degree-${degree.number}`);
        if (degree.flat) classes.push('flat');
      }
      return `<span class="${classes.join(' ')}">${names.map((n) => `<span>${n}</span>`).join('')}</span>`;
    };

    holder.innerHTML = neckMarkup(screenOrientation(), {
      label: (string) => dot(pitchClassAt(string, 0)),
      cell: (string, fret) => dot(pitchClassAt(string, fret)),
    });

    legend.hidden = !settings.colorNotes;
    legend.innerHTML = settings.colorNotes
      ? Array.from({ length: 12 }, (_, i) => mod12(settings.root + i))
          .filter(isShown)
          .map((note) => `<span class="degree-item">${dot(note)}<span>${degreeLabel(degreeOf(note, settings.root))}</span></span>`)
          .join('')
      : '';
  };

  const menu = attachOptionsMenu(main, learnFretboardOptions, { onClose: render });
  const query = landscapeQuery();
  query.addEventListener('change', render);
  render();

  return () => {
    query.removeEventListener('change', render);
    menu.dispose();
  };
}
