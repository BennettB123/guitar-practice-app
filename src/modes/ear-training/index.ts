import type { PracticeMode } from '../registry';
import { createSettingsPage } from '../shared/settingsPage';
import { renderEarTrainingGame } from './game';
import { earTrainingOptions } from './options';

const icon = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <path class="pick" d="M32 4C17 4 7 11 7 22c0 15 15 31 25 38 10-7 25-23 25-38C57 11 47 4 32 4z"/>
  <ellipse class="dot" cx="20" cy="33" rx="4.6" ry="3.6" transform="rotate(-20 20 33)"/>
  <line class="stem" x1="24" y1="32" x2="24" y2="16"/>
  <ellipse class="dot" cx="33" cy="27" rx="4.6" ry="3.6" transform="rotate(-20 33 27)"/>
  <line class="stem" x1="37" y1="26" x2="37" y2="10"/>
  <path class="sound-wave" d="M43 18c3 3 3 9 0 12M47 14c5 5 5 15 0 20"/>
  <text x="32" y="53" text-anchor="middle" class="qmark">?</text>
</svg>`;

export const earTrainingMode: PracticeMode = {
  id: 'ear-training',
  section: 'without-guitar',
  title: 'Interval Ear Training',
  tagline: 'Name the interval you hear',
  icon,
  entryPath: '/ear-training',
  routes: {
    '/ear-training': createSettingsPage({
      title: 'Interval Ear Training',
      intro: "You'll hear two notes, one after the other. Tap the interval between them.",
      options: earTrainingOptions,
      playPath: '/ear-training/play',
    }),
    '/ear-training/play': renderEarTrainingGame,
  },
};
