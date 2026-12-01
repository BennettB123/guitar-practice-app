import type { PracticeMode } from '../registry';
import { createSettingsPage } from '../shared/settingsPage';
import { INTERVAL_TRAINING_SETTINGS_KEY, renderIntervalTrainingGame } from './game';

const icon = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <path class="pick" d="M32 4C17 4 7 11 7 22c0 15 15 31 25 38 10-7 25-23 25-38C57 11 47 4 32 4z"/>
  <path class="interval-arc" d="M21 38 C21 22 43 18 43 22" />
  <circle class="dot" cx="21" cy="40" r="5"/>
  <circle class="dot" cx="43" cy="22" r="5"/>
  <text x="32" y="55" text-anchor="middle" class="qmark">?</text>
</svg>`;

export const intervalTrainingMode: PracticeMode = {
  id: 'interval-training',
  section: 'without-guitar',
  title: 'Interval Training',
  tagline: 'Find the note an interval above',
  icon,
  entryPath: '/interval-training',
  routes: {
    '/interval-training': createSettingsPage({
      title: 'Interval Training',
      intro:
        'You\'ll see an interval and a starting note, like "3rd of C". Tap the note that interval lands on above it (E).',
      storageKey: INTERVAL_TRAINING_SETTINGS_KEY,
      playPath: '/interval-training/play',
      intervalOptions: true,
      naturalsHint: 'Starting notes are only A, B, C, D, E, F, G (no sharps or flats)',
    }),
    '/interval-training/play': renderIntervalTrainingGame,
  },
};
