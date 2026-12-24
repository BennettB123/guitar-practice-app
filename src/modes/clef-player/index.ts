import type { PracticeMode } from '../registry';
import { createSettingsPage } from '../shared/settingsPage';
import { renderClefPlayerGame } from './game';
import { clefPlayerOptions } from './options';

const icon = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <path class="pick" d="M32 4C17 4 7 11 7 22c0 15 15 31 25 38 10-7 25-23 25-38C57 11 47 4 32 4z"/>
  <g class="fretboard">
    <line x1="14" y1="18" x2="50" y2="18"/><line x1="14" y1="24" x2="50" y2="24"/>
    <line x1="14" y1="30" x2="50" y2="30"/><line x1="14" y1="36" x2="50" y2="36"/>
    <line x1="14" y1="42" x2="50" y2="42"/>
  </g>
  <ellipse class="dot" cx="30" cy="33" rx="5" ry="3.8" transform="rotate(-20 30 33)"/>
  <line class="stem" x1="34.6" y1="32" x2="34.6" y2="12"/>
</svg>`;

export const clefPlayerMode: PracticeMode = {
  id: 'clef-player',
  section: 'with-guitar',
  title: 'Play Note on Clef',
  tagline: 'Read the staff, play the exact note',
  icon,
  entryPath: '/clef-player',
  routes: {
    '/clef-player': createSettingsPage({
      title: 'Play Note on Clef',
      intro:
        "A note will appear on the treble clef. Play it on your guitar in the exact octave shown — the app listens through your microphone. Notes range from the open low E string to the 12th fret on the high E string.",
      options: clefPlayerOptions,
      playPath: '/clef-player/play',
    }),
    '/clef-player/play': renderClefPlayerGame,
  },
};
