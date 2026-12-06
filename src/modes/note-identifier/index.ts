import type { PracticeMode } from '../registry';
import { createSettingsPage } from '../shared/settingsPage';
import { NOTE_IDENTIFIER_SETTINGS_KEY, renderIdentifierGame } from './game';

const icon = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <path class="pick" d="M32 4C17 4 7 11 7 22c0 15 15 31 25 38 10-7 25-23 25-38C57 11 47 4 32 4z"/>
  <g class="fretboard">
    <line x1="16" y1="18" x2="48" y2="18"/><line x1="16" y1="24" x2="48" y2="24"/>
    <line x1="16" y1="30" x2="48" y2="30"/><line x1="16" y1="36" x2="48" y2="36"/>
    <line x1="24" y1="14" x2="24" y2="40" class="fret"/><line x1="32" y1="14" x2="32" y2="40" class="fret"/>
    <line x1="40" y1="14" x2="40" y2="40" class="fret"/>
  </g>
  <circle class="dot" cx="36" cy="24" r="4.5"/>
  <text x="32" y="53" text-anchor="middle" class="qmark">?</text>
</svg>`;

export const noteIdentifierMode: PracticeMode = {
  id: 'note-identifier',
  section: 'without-guitar',
  title: 'Identify Note on Fretboard',
  tagline: 'Name the note shown on the neck',
  icon,
  entryPath: '/note-identifier',
  routes: {
    '/note-identifier': createSettingsPage({
      title: 'Identify Note on Fretboard',
      intro: 'A blue dot will appear on the fretboard. Tap the name of the note it marks.',
      storageKey: NOTE_IDENTIFIER_SETTINGS_KEY,
      playPath: '/note-identifier/play',
      stringSelection: true,
      hideFretboardOption: true,
    }),
    '/note-identifier/play': renderIdentifierGame,
  },
};
