import type { PracticeMode } from '../registry';
import { createSettingsPage } from '../shared/settingsPage';
import { NOTE_FINDER_SETTINGS_KEY, renderGame } from './game';

const icon = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <path class="pick" d="M32 4C17 4 7 11 7 22c0 15 15 31 25 38 10-7 25-23 25-38C57 11 47 4 32 4z"/>
  <g class="fretboard">
    <line x1="18" y1="20" x2="46" y2="20"/><line x1="18" y1="26" x2="46" y2="26"/>
    <line x1="18" y1="32" x2="46" y2="32"/><line x1="18" y1="38" x2="46" y2="38"/>
    <line x1="26" y1="16" x2="26" y2="42" class="fret"/><line x1="38" y1="16" x2="38" y2="42" class="fret"/>
  </g>
  <circle class="dot" cx="32" cy="26" r="4.5"/>
</svg>`;

export const noteFinderMode: PracticeMode = {
  id: 'note-finder',
  section: 'with-guitar',
  title: 'Play Note by String',
  tagline: 'Learn the notes on the fretboard',
  icon,
  entryPath: '/note-finder',
  routes: {
    '/note-finder': createSettingsPage({
      title: 'Play Note by String',
      intro:
        "You'll be asked to play a note on a specific string. Play it on your guitar and the app will listen through your microphone.",
      storageKey: NOTE_FINDER_SETTINGS_KEY,
      playPath: '/note-finder/play',
      stringSelection: true,
    }),
    '/note-finder/play': renderGame,
  },
};
