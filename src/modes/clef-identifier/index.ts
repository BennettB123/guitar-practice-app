import type { PracticeMode } from '../registry';
import { createSettingsPage } from '../shared/settingsPage';
import { CLEF_IDENTIFIER_SETTINGS_KEY, renderClefIdentifierGame } from './game';

const icon = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <path class="pick" d="M32 4C17 4 7 11 7 22c0 15 15 31 25 38 10-7 25-23 25-38C57 11 47 4 32 4z"/>
  <g class="fretboard">
    <line x1="14" y1="16" x2="50" y2="16"/><line x1="14" y1="22" x2="50" y2="22"/>
    <line x1="14" y1="28" x2="50" y2="28"/><line x1="14" y1="34" x2="50" y2="34"/>
    <line x1="14" y1="40" x2="50" y2="40"/>
  </g>
  <ellipse class="dot" cx="30" cy="31" rx="5" ry="3.8" transform="rotate(-20 30 31)"/>
  <line class="stem" x1="34.6" y1="30" x2="34.6" y2="11"/>
  <text x="32" y="55" text-anchor="middle" class="qmark">?</text>
</svg>`;

export const clefIdentifierMode: PracticeMode = {
  id: 'clef-identifier',
  section: 'without-guitar',
  title: 'Identify Note on Clef',
  tagline: 'Name the note on the staff',
  icon,
  entryPath: '/clef-identifier',
  routes: {
    '/clef-identifier': createSettingsPage({
      title: 'Identify Note on Clef',
      intro: 'A note will appear on the treble clef. Tap the name of the note.',
      storageKey: CLEF_IDENTIFIER_SETTINGS_KEY,
      playPath: '/clef-identifier/play',
      keySignatureOption: true,
    }),
    '/clef-identifier/play': renderClefIdentifierGame,
  },
};
